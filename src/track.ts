// COIS-4480H Assignment 4: Simple race track simulator
// Yash Patel (Student ID: 0760718)

// Race track
//
// We create a set of points which define the road (half square on one side and half circular on the other).
// We then connect these points together using a special type of smooth curve (called a Catmull-Rom) which passes through all of them.
// Finally we construct the road by moving half way across the road (to left and right) relative to this curve.

// Track settings
const SIZE = 35;          // half the width of the whole track (in metres)
const CORNER = 10;        // how round the two square corners are
const GAP = 8;            // about how far apart the points are
const STEPS = 30;         // how many small pieces we cut each part of the curve into

export const ROAD_WIDTH = 9;


// Step 1: the list of points the road goes through

function makeTrackPoints(): number[][] {
    const points: number[][] = [];

    // Adds points in a straight line from (x1, z1) to (x2, z2)
    function addLine(x1: number, z1: number, x2: number, z2: number) {
        const length = Math.sqrt((x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1));
        const count = Math.round(length / GAP);
        for (let i = 0; i < count; i++) {
            const t = i / count;
            points.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
        }
    }

    // Adds points around part of a circle (angles in degrees)
    function addArc(centerX: number, centerZ: number, radius: number, startAngle: number, endAngle: number) {
        const arcLength = (endAngle - startAngle) * Math.PI / 180 * radius;
        const count = Math.max(2, Math.round(arcLength / GAP));
        for (let i = 0; i < count; i++) {
            const angle = (startAngle + (endAngle - startAngle) * i / count) * Math.PI / 180;
            points.push([centerX + radius * Math.cos(angle), centerZ + radius * Math.sin(angle)]);
        }
    }

    // Half square on the right
    addLine(0, -SIZE, SIZE - CORNER, -SIZE);                        // bottom straight (the start line is here)
    addArc(SIZE - CORNER, -SIZE + CORNER, CORNER, -90, 0);          // bottom-right corner
    addLine(SIZE, -SIZE + CORNER, SIZE, SIZE - CORNER);             // right straight
    addArc(SIZE - CORNER, SIZE - CORNER, CORNER, 0, 90);            // top-right corner
    addLine(SIZE - CORNER, SIZE, 0, SIZE);                          // top straight

    // Half circle on the left
    addArc(0, 0, SIZE, 90, 270);

    return points;
}


// Step 2: the Catmull-Rom spline

// Gives a point on the curve between b and c. a and d are the points before and after.
// t goes from 0 (at b) to 1 (at c). We call this once for x and once for z.
function catmullRom(a: number, b: number, c: number, d: number, t: number): number {
    const part1 = 2 * b;
    const part2 = (-a + c) * t;
    const part3 = (2 * a - 5 * b + 4 * c - d) * t * t;
    const part4 = (-a + 3 * b - 3 * c + d) * t * t * t;
    return 0.5 * (part1 + part2 + part3 + part4);
}


// Step 3: the track (centre line + road mesh)

export class Track {
    public points: number[][] = [];       // the centre of the road, cut into many small pieces
    public directions: number[][] = [];   // which way the road goes at each point (length 1)

    public vertices: Float32Array;        // road mesh: x, y, z, u, v, nx, ny, nz for every vertex
    public indices: Uint16Array;          // which vertices make each triangle

    public constructor() {
        const controlPoints = makeTrackPoints();
        const n = controlPoints.length;

        // Make the smooth centre line
        for (let i = 0; i < n; i++) {
            // the 4 points around this part of the curve (the % n wraps around, because the track is a loop)
            const a = controlPoints[(i - 1 + n) % n];
            const b = controlPoints[i];
            const c = controlPoints[(i + 1) % n];
            const d = controlPoints[(i + 2) % n];

            for (let s = 0; s < STEPS; s++) {
                const t = s / STEPS;
                const x = catmullRom(a[0], b[0], c[0], d[0], t);
                const z = catmullRom(a[1], b[1], c[1], d[1], t);
                this.points.push([x, z]);
            }
        }

        // Find the direction at each point (towards the next point)
        const count = this.points.length;
        let distance = 0;
        const distanceAlong: number[] = [];

        for (let i = 0; i < count; i++) {
            const here = this.points[i];
            const next = this.points[(i + 1) % count];
            const dx = next[0] - here[0];
            const dz = next[1] - here[1];
            const length = Math.sqrt(dx * dx + dz * dz);

            this.directions.push([dx / length, dz / length]);
            distanceAlong.push(distance);
            distance += length;
        }

        // Make the road: one vertex on the left edge and one on the right edge of every point.
        // u = metres along the track, v = 0 on the left, 1 on the right.
        const vertexData: number[] = [];
        const half = ROAD_WIDTH / 2;

        for (let i = 0; i <= count; i++) {
            const k = i % count;   // the last one goes back to the start so the road joins up
            const x = this.points[k][0];
            const z = this.points[k][1];

            // "left" is the direction turned 90 degrees
            const leftX = -this.directions[k][1];
            const leftZ = this.directions[k][0];

            let u = distanceAlong[k];
            if (i === count) u = distance;

            // left edge: position, texture coordinate, normal (pointing up)
            vertexData.push(x + leftX * half, 0.02, z + leftZ * half, u, 0, 0, 1, 0);
            // right edge
            vertexData.push(x - leftX * half, 0.02, z - leftZ * half, u, 1, 0, 1, 0);
        }
        this.vertices = new Float32Array(vertexData);

        // Two triangles between each pair of points
        const indexData: number[] = [];
        for (let i = 0; i < count; i++) {
            const leftNow = i * 2;
            const rightNow = i * 2 + 1;
            const leftNext = i * 2 + 2;
            const rightNext = i * 2 + 3;
            indexData.push(leftNow, rightNow, leftNext);
            indexData.push(leftNext, rightNow, rightNext);
        }
        this.indices = new Uint16Array(indexData);
    }

    // Finds the point on the centre line that is closest to (x, z).
    // Returns its number and how far away it is.
    public findClosest(x: number, z: number) {
        let closest = 0;
        let closestDistance = 999999;

        for (let i = 0; i < this.points.length; i++) {
            const dx = this.points[i][0] - x;
            const dz = this.points[i][1] - z;
            const d = Math.sqrt(dx * dx + dz * dz);
            if (d < closestDistance) {
                closestDistance = d;
                closest = i;
            }
        }

        return { index: closest, distance: closestDistance };
    }
}
