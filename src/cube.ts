// COIS-4480H Assignment 4
// Yash Patel (Student ID: 0760718)

import { vec2, vec3 } from 'mv-redux';

// Makes the vertex data for a cube: position, texture coordinate and normal for every corner.
export function generateCubeVertices(): Float32Array {
    const faces = [

        [
            // Front (facing camera, towards +z)
            [ vec3(-0.5, +0.5, +0.5), vec2(0, 1), vec3( 0,  0, +1) ], // TL
            [ vec3(-0.5, -0.5, +0.5), vec2(0, 0), vec3( 0,  0, +1) ], // BL
            [ vec3(+0.5, +0.5, +0.5), vec2(1, 1), vec3( 0,  0, +1) ], // TR
            [ vec3(+0.5, -0.5, +0.5), vec2(1, 0), vec3( 0,  0, +1) ], // BR
        ],
        [
            // Right (+x)
            [ vec3(+0.5, +0.5, +0.5), vec2(0, 1), vec3(+1,  0,  0) ], 
            [ vec3(+0.5, -0.5, +0.5), vec2(0, 0), vec3(+1,  0,  0) ], 
            [ vec3(+0.5, +0.5, -0.5), vec2(1, 1), vec3(+1,  0,  0) ], 
            [ vec3(+0.5, -0.5, -0.5), vec2(1, 0), vec3(+1,  0,  0) ], 
        ],
        [
            // Left (-x)
            [ vec3(-0.5, +0.5, -0.5), vec2(0, 1), vec3(-1,  0,  0) ], 
            [ vec3(-0.5, -0.5, -0.5), vec2(0, 0), vec3(-1,  0,  0) ], 
            [ vec3(-0.5, +0.5, +0.5), vec2(1, 1), vec3(-1,  0,  0) ], 
            [ vec3(-0.5, -0.5, +0.5), vec2(1, 0), vec3(-1,  0,  0) ], 
        ],
        [
            // Top (+y)
            [ vec3(-0.5, +0.5, -0.5), vec2(0, 1), vec3( 0, +1,  0) ], 
            [ vec3(-0.5, +0.5, +0.5), vec2(0, 0), vec3( 0, +1,  0) ], 
            [ vec3(+0.5, +0.5, -0.5), vec2(1, 1), vec3( 0, +1,  0) ], 
            [ vec3(+0.5, +0.5, +0.5), vec2(1, 0), vec3( 0, +1,  0) ], 
        ],
        [
            // Bottom (-y)
            [ vec3(-0.5, -0.5, +0.5), vec2(0, 1), vec3( 0, -1,  0) ], 
            [ vec3(-0.5, -0.5, -0.5), vec2(0, 0), vec3( 0, -1,  0) ], 
            [ vec3(+0.5, -0.5, +0.5), vec2(1, 1), vec3( 0, -1,  0) ], 
            [ vec3(+0.5, -0.5, -0.5), vec2(1, 0), vec3( 0, -1,  0) ], 
        ],
        [
            // Rear (-z)
            [ vec3(+0.5, +0.5, -0.5), vec2(0, 1), vec3( 0,  0, -1) ], 
            [ vec3(+0.5, -0.5, -0.5), vec2(0, 0), vec3( 0,  0, -1) ], 
            [ vec3(-0.5, +0.5, -0.5), vec2(1, 1), vec3( 0,  0, -1) ], 
            [ vec3(-0.5, -0.5, -0.5), vec2(1, 0), vec3( 0,  0, -1) ], 
        ],
    ];

    // Turn each square face into 2 triangles by repeating the 3rd and 2nd corners: [1, 2, 3, 4] -> [1, 2, 3] [4, 3, 2].
    for (const face of faces) {
        face.push(face[2], face[1]);
    }

    // Flatten everything into one list of numbers
    return new Float32Array(faces.flat(3));
}
