// COIS-4480H Assignment 4: Simple race track simulator
// Yash Patel (Student ID: 0760718)

// This file sets up WebGL, reads the keyboard, moves the cars and draws everything.

import { lookAtMatrix, mult, normalMatrix, perspectiveMatrix, radians, rotationMatrix, scaleMatrix, translationMatrix, vec3 } from 'mv-redux';
import type { Mat4 } from 'mv-redux';
import { compileShader, initCanvas, linkProgram } from 'mv-redux/init';

import vertexShaderSource from './shaders/scene.vert';
import fragmentShaderSource from './shaders/lit.frag';

import { Car } from './car';
import { Track } from './track';
import { generateCubeVertices } from './cube';

import './menu.css';



const canvas = document.querySelector('canvas')!;
const gl = initCanvas(canvas);

gl.viewport(0, 0, canvas.width, canvas.height);
// Set the background colour and enable depth testing (so closer objects hide further ones)
gl.clearColor(0.65, 0.8, 0.95, 1.0);   
gl.enable(gl.DEPTH_TEST);

const program = linkProgram(gl,
    compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource),
    compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource));
gl.useProgram(program);

// Get the locations of the uniform variables in the shader program
const uModel = gl.getUniformLocation(program, 'uModel');
const uView = gl.getUniformLocation(program, 'uView');
const uProjection = gl.getUniformLocation(program, 'uProjection');
const uNormalMatrix = gl.getUniformLocation(program, 'uNormalMatrix');
const uLightPosition = gl.getUniformLocation(program, 'uLightPosition');
const uCameraPosition = gl.getUniformLocation(program, 'uCameraPosition');
const uColor = gl.getUniformLocation(program, 'uColor');
const uShininess = gl.getUniformLocation(program, 'uShininess');
const uSpecular = gl.getUniformLocation(program, 'uSpecular');
const uIsRoad = gl.getUniformLocation(program, 'uIsRoad');

// These never change, so we only send them once
gl.uniform4fv(uLightPosition, [0.4, 0.9, 0.3, 0.0]);   // the sun (w = 0 means a direction)
gl.uniform1f(uShininess, 48.0);

// The projection matrix (perspective) never changes, so we only send it once
const projection = perspectiveMatrix(radians(60), canvas.width / canvas.height, 0.1, 400);
gl.uniformMatrix4fv(uProjection, false, projection.flat());




// Both meshes use the same layout for each vertex: position (3 floats) + texture coordinate (2) + normal (3)
const FLOAT_SIZE = 4;                    
const STRIDE = 8 * FLOAT_SIZE;           

// Makes a VAO, puts the vertex data on the GPU and describes the layout.
// If there are indices, it also makes an index buffer.
function makeMesh(vertices: Float32Array, indices: Uint16Array | null) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);                // aPosition
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE, 3 * FLOAT_SIZE);   // aTexCoord
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, STRIDE, 5 * FLOAT_SIZE);   // aNormal
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.enableVertexAttribArray(2);

    if (indices !== null) {
        const indexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    }

    return vao;
}

// The track and the cube mesh (used for the grass and the car parts) are made once and reused every frame.
const track = new Track();
const roadMesh = makeMesh(track.vertices, track.indices);
const cubeMesh = makeMesh(generateCubeVertices(), null);   


// Car objects: myCar is the player's car, computerCar is the rival car (which can be turned off)
const myCar = new Car([0.85, 0.12, 0.12]);        // red: you
const computerCar = new Car([0.15, 0.35, 0.85]);  // blue: the computer

function restart() {
    // Put the cars back on the start line
    myCar.moveToStart(track, -2);        
    // make the computer car start on the other side of the road, so they don't crash into each other at the start
    computerCar.moveToStart(track, 2);   
}
restart();



// Buttons and keys to control the cars and camera. The car can be controlled with the arrow keys or WASD. The camera can be toggled between chase and overhead view with the C key or the button on the page. The R key or the reset button puts both cars back on the start line. The computer car can be turned on/off with a checkbox, and its autopilot can be turned on/off with another checkbox.
let upKey = false;
let downKey = false;
let leftKey = false;
let rightKey = false;
let chaseCamera = true;

window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();

    // arrow keys or WASD to control the car
    if (key === 'arrowup' || key === 'w') upKey = true;
    if (key === 'arrowdown' || key === 's') downKey = true;
    if (key === 'arrowleft' || key === 'a') leftKey = true;
    if (key === 'arrowright' || key === 'd') rightKey = true;

    if (key === 'c') chaseCamera = !chaseCamera;
    if (key === 'r') restart();

    // stop the arrow keys from scrolling the page
    if (key.startsWith('arrow')) event.preventDefault();
});

// When the keys are released, stop controlling the car
window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();

    if (key === 'arrowup' || key === 'w') upKey = false;
    if (key === 'arrowdown' || key === 's') downKey = false;
    if (key === 'arrowleft' || key === 'a') leftKey = false;
    if (key === 'arrowright' || key === 'd') rightKey = false;
});

// HTML elements to control the computer car and show the speed, lap and times
const computerCarCheckbox = document.getElementById('rival') as HTMLInputElement;
const autopilotCheckbox = document.getElementById('auto') as HTMLInputElement;
const infoText = document.getElementById('hud')!;

// Buttons on the page to control the camera and reset the cars
document.getElementById('camera')!.addEventListener('click', () => chaseCamera = !chaseCamera);
document.getElementById('reset')!.addEventListener('click', restart);




// Draws one cube with this model matrix, colour and shininess
function drawCube(model: Mat4, color: number[], specular: number) {
    gl.uniformMatrix4fv(uModel, false, model.flat());
    gl.uniformMatrix3fv(uNormalMatrix, false, normalMatrix(model, true).flat());
    gl.uniform3fv(uColor, color);
    gl.uniform1f(uSpecular, specular);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
}

// Draws a car out of cubes. This is hierarchical modelling (like a scene graph):
// every part's matrix = the car's matrix × the part's own matrix,
// so when the car moves or turns, all the parts move with it.
function drawCar(car: Car) {
    const carMatrix = mult(translationMatrix(vec3(car.x, 0, car.z)), rotationMatrix('y', car.heading));

    // Body (the main cube)
    let part = mult(translationMatrix(vec3(0, 0.6, 0)), scaleMatrix(vec3(1.8, 0.5, 3.8)));
    drawCube(mult(carMatrix, part), car.color, 0.6);

    // Cabin (dark windows)
    part = mult(translationMatrix(vec3(0, 1.05, -0.3)), scaleMatrix(vec3(1.4, 0.45, 1.8)));
    drawCube(mult(carMatrix, part), [0.12, 0.14, 0.2], 0.9);

    // Spoiler on the back
    part = mult(translationMatrix(vec3(0, 0.95, -1.75)), scaleMatrix(vec3(1.8, 0.1, 0.4)));
    drawCube(mult(carMatrix, part), [0.1, 0.1, 0.1], 0.0);

    // Four wheels: x = left/right side, z = front/back
    const wheelPositions = [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.25], [0.95, -1.25]];

    for (let i = 0; i < 4; i++) {
        const wx = wheelPositions[i][0];
        const wz = wheelPositions[i][1];

        let wheel = translationMatrix(vec3(wx, 0.35, wz));

        // the front wheels (z > 0) turn left and right with the steering
        if (wz > 0) {
            wheel = mult(wheel, rotationMatrix('y', car.steering));
        }

        // all wheels roll
        wheel = mult(wheel, rotationMatrix('x', car.wheelTurn));
        wheel = mult(wheel, scaleMatrix(vec3(0.3, 0.7, 0.7)));

        drawCube(mult(carMatrix, wheel), [0.08, 0.08, 0.08], 0.0);
    }
}

// Shows a time like "12.34 s", or "–" if there is no time yet
function showTime(seconds: number): string {
    if (seconds === 0) return '–';
    return seconds.toFixed(2) + ' s';
}




let lastTime = 0;

function draw(now: number) {
    // How many seconds since the last frame (at most 1/30 s, so a slow frame doesn't break the physics)
    let time = (now - lastTime) / 1000;
    lastTime = now;
    if (time > 1 / 30 || time < 0) time = 1 / 30;

    // Move my car (with the keyboard, or the autopilot)
    if (autopilotCheckbox.checked) {
        const controls = myCar.autopilot(track);
        myCar.update(controls[0], controls[1], controls[2], track, time);
        // If the autopilot is on, the player can't control the car with the keyboard
    } else {
        const gas = upKey ? 1 : 0;
        const brake = downKey ? 1 : 0;
        let steer = 0;
        if (leftKey) steer = steer + 1;
        if (rightKey) steer = steer - 1;
        myCar.update(gas, brake, steer, track, time);
    }

    // Move the computer car (if it's turned on, and if the autopilot is on)
    if (computerCarCheckbox.checked) {
        const controls = computerCar.autopilot(track);
        computerCar.update(controls[0], controls[1], controls[2], track, time);
    }

    // Camera position and view matrix. If chaseCamera is true, the camera is behind and above my car, looking a bit in front of it. If chaseCamera is false, the camera is high above the whole track, looking down at it.
    let eye;
    let target;
    if (chaseCamera) {
        // behind and above my car, looking a bit in front of it
        const forwardX = Math.sin(myCar.heading);
        const forwardZ = Math.cos(myCar.heading);
        eye = vec3(myCar.x - forwardX * 9, 4, myCar.z - forwardZ * 9);
        target = vec3(myCar.x + forwardX * 6, 1, myCar.z + forwardZ * 6);
    } else {
        // high above the whole track
        eye = vec3(0, 105, 18);
        target = vec3(0, 0, 2);
    }

    // The view matrix and the camera position never change during the frame, so we only send them once
    const view = lookAtMatrix(eye, target);
    gl.uniformMatrix4fv(uView, false, view.flat());
    gl.uniform3fv(uCameraPosition, eye);

    // Clear the screen and draw everything
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Grass: one big flat cube
    gl.uniform1i(uIsRoad, 0);
    gl.bindVertexArray(cubeMesh);
    const grass = mult(translationMatrix(vec3(0, -0.05, 0)), scaleMatrix(vec3(320, 0.1, 320)));
    drawCube(grass, [0.33, 0.6, 0.28], 0.0);

    // Road: the track mesh, with a different shader for the road (no specular highlight)
    gl.uniform1i(uIsRoad, 1);
    const noMove = translationMatrix(vec3(0, 0, 0));
    gl.uniformMatrix4fv(uModel, false, noMove.flat());
    gl.uniformMatrix3fv(uNormalMatrix, false, normalMatrix(noMove, true).flat());
    gl.uniform1f(uSpecular, 0.05);
    gl.bindVertexArray(roadMesh);
    gl.drawElements(gl.TRIANGLES, track.indices.length, gl.UNSIGNED_SHORT, 0);

    // Cars: myCar and computerCar (if it's turned on)
    gl.uniform1i(uIsRoad, 0);
    gl.bindVertexArray(cubeMesh);
    drawCar(myCar);
    if (computerCarCheckbox.checked) {
        drawCar(computerCar);
    }

    // Speed, lap and times at the top of the screen
    const kmh = Math.abs(myCar.speed * 3.6).toFixed(0);
    let lap = myCar.lap;
    if (lap < 1) lap = 1;
    let text = '<b>' + kmh + ' km/h</b> · Lap ' + lap + ' · time ' + showTime(myCar.lapTime) + ' · best ' + showTime(myCar.bestLap);
    if (myCar.offRoad) text = text + ' · <b>OFF ROAD</b>';
    infoText.innerHTML = text;

    // Request the next frame to keep animating
    requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
