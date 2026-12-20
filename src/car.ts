// COIS-4480H Assignment 4: Simple race track simulator
// Yash Patel (Student ID: 0760718)


// Used to control a car (move it, count number of laps etc). Also includes a computer controlled driver.
// For the car I used a ‘bicycle’ model – with 2 front wheels which function as a single steering wheel and 2 rear wheels which function as a single non-steering wheel.
// For each frame:
// speed = speed + acceleration * time
// heading = heading + (speed/wheelbase)tan(steering)time
// x = x + speedsin(heading)time
// z = z + speedcos(heading)time

import { Track, ROAD_WIDTH } from './track';


// car settings
const WHEELBASE = 2.6;       // space between front and back wheels
const MAX_STEERING = 0.55;   // max wheel turn (radians)
const ENGINE = 14;           // engine power
const BRAKES = 22;           // brake power
const AIR_DRAG = 0.012;      // air push back more when going fast
const ROAD_FRICTION = 0.35;  // road slows the car a little
const GRASS_FRICTION = 2.1;  // grass slows the car a lot
const WHEEL_SIZE = 0.35;     // wheel radius


export class Car {
    // position and direction
    public x = 0;
    public z = 0;
    // heading = angle the car is facing, 0 = facing +z
    public heading = 0;    
    // speed = how fast the car is going, negative = backwards
    public speed = 0;     

    // for drawing the wheels
    // steering = how much the front wheels are turned
    public steering = 0;  
    // wheelTurn = how much the wheels rolled
    public wheelTurn = 0;  

    public offRoad = false;
    public color: number[];

    // laps time, best lap time, and which lap the car is on
    public lap = 0;
    public lapTime = 0;
    public bestLap = 0;    
    private lastPoint = 0;

    public constructor(color: number[]) {
        this.color = color;
    }

    // put the car on start line
    // side = how far left (+) or right (-) from the middle of the road
    public moveToStart(track: Track, side: number) {
        let count = track.points.length;    
        // start a few points before the start line so the car can drive onto the track
        let start = count - 4;  

        let point = track.points[start];
        let direction = track.directions[start];

        // move sideways from the middle of the road
        this.x = point[0] - direction[1] * side;
        this.z = point[1] + direction[0] * side;

        // face the same way as the road
        let startHeading = Math.atan2(direction[0], direction[1]);
        this.heading = startHeading;

        // reset everything else
        this.speed = 0;
        this.steering = 0;
        this.lap = 0;
        this.lapTime = 0;
        this.bestLap = 0;
        this.lastPoint = start;
    }

    // move the car for one frame
    // gas and brake are 0 or 1, steer is 1 (left), 0, or -1 (right)
    public update(gas: number, brake: number, steer: number, track: Track, time: number) {

        // check if car is on the road or not
        let closest = this.findClosest(track);
        let halfRoad = ROAD_WIDTH / 2;
        if (closest.distance > halfRoad) {
            this.offRoad = true;
        } else {
            this.offRoad = false;
        }

       
        // turn the wheels less when its going fast so the car dont spin
        let speedAmount = Math.abs(this.speed);
        let targetSteering = steer * MAX_STEERING;
        targetSteering = targetSteering / (1 + speedAmount * 0.04);

        // move the wheel slowly toward the target
        let change = targetSteering - this.steering;
        let howFast = time * 8;
        if (howFast > 1) {
            howFast = 1;
        }
        this.steering = this.steering + change * howFast;

        // acceleration = how much the speed changes this frame (m/s^2)
        let acceleration = 0;

        // engine (more push when going slower)
        let enginePush = gas * ENGINE;
        acceleration = acceleration + enginePush;

        // brake (or go backwards if already stopped)
        if (brake == 1) {
            if (this.speed > 0.5) {
                acceleration = acceleration - BRAKES;
            } else {
                acceleration = acceleration - ENGINE / 2;
            }
        }

        // air drag (more drag when going faster)
        acceleration = acceleration - AIR_DRAG * this.speed * Math.abs(this.speed);

        // friction from the road or the grass
        let friction = 0;
        if (this.offRoad == true) {
            friction = GRASS_FRICTION * this.speed;
        } else {
            friction = ROAD_FRICTION * this.speed;
        }
        acceleration = acceleration - friction;

        // new speed v = old speed + acceleration * time
        let newSpeed = this.speed + acceleration * time;
        this.speed = newSpeed;

        // if the car almost stopped and no key is press, just stop it
        if (Math.abs(this.speed) < 0.05) {
            if (gas == 0 && brake == 0) {
                this.speed = 0;
            }
        }

        // turning (bicycle model) 
        let turnRate = (this.speed / WHEELBASE) * Math.tan(this.steering);
        this.heading = this.heading + turnRate * time;

        // moving forward to the direction car is facing
        this.x = this.x + Math.sin(this.heading) * this.speed * time;
        this.z = this.z + Math.cos(this.heading) * this.speed * time;

        // spin the wheels
        this.wheelTurn = this.wheelTurn + this.speed * time / WHEEL_SIZE;

        // lap timer
        this.lapTime = this.lapTime + time;

        // a new lap is when car go from end of the track (last 10%) to the start (first 10%)
        let count = track.points.length;
        let wasAtEnd = this.lastPoint > count * 0.9;
        let nowAtStart = closest.index < count * 0.1;

        if (wasAtEnd && nowAtStart) {
            // save the best lap (only after the first full lap)
            if (this.lap > 0) {
                if (this.bestLap == 0) {
                    this.bestLap = this.lapTime;
                } else if (this.lapTime < this.bestLap) {
                    this.bestLap = this.lapTime;
                }
            }
            this.lap = this.lap + 1;
            this.lapTime = 0;
        }

        this.lastPoint = closest.index;
    }

    // Find the nearest track point and its distance from the car.
    private findClosest(track: Track): { index: number; distance: number } {
        return track.findClosest(this.x, this.z);
    }

    // computer driver
    // it look at a point bit ahead on the road and steer to it
    // it also slows down before sharp turns
    // returns [gas, brake, steer]
    public autopilot(track: Track): number[] {
        let count = track.points.length;
        let closest = this.findClosest(track);

        // the point to drive towards (12 points ahead)
        let aheadIndex = (closest.index + 12) % count;
        let target = track.points[aheadIndex];

        // angle we want to face
        let dx = target[0] - this.x;
        let dz = target[1] - this.z;
        let wantedHeading = Math.atan2(dx, dz);

        // how much we need to turn
        let difference = wantedHeading - this.heading;

        // keep it between -180 and 180 degrees
        while (difference > Math.PI) {
            difference = difference - 2 * Math.PI;
        }
        while (difference < -Math.PI) {
            difference = difference + 2 * Math.PI;
        }

        // steer more when the difference is bigger (max 1)
        let steer = difference * 2.5;
        if (steer > 1) {
            steer = 1;
        }
        if (steer < -1) {
            steer = -1;
        }

        // how sharp is the turn coming up?
        // compare the road direction now and 30 points ahead with a dot product
        let now = track.directions[closest.index];
        let later = track.directions[(closest.index + 30) % count];

        let dot = now[0] * later[0] + now[1] * later[1];
        if (dot > 1) {
            dot = 1;
        }
        if (dot < -1) {
            dot = -1;
        }
        let bend = Math.acos(dot);   // angle of the turn

        // more sharp turn = slower speed, but not more slow then 8
        let targetSpeed = 24 - bend * 12;
        if (targetSpeed < 8) {
            targetSpeed = 8;
        }

        // gas or brake to reach the target speed (with a bit of tolerance)
        let gas = 0;
        let brake = 0;
        if (this.speed < targetSpeed) {
            gas = 1;
        }
        if (this.speed > targetSpeed + 3) {
            brake = 1;
        }

        let controls = [gas, brake, steer];
        return controls;
    }
}
