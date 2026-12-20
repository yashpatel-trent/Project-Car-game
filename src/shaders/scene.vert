#version 300 es

// COIS-4480H Assignment 4: Simple race track simulator
// Assignment 4
// Simple race car simulation

// Vertex Shader – handles all (road, grass and car). 
//For each vertex it sets its location and sends this along with a normal vector and texture coordinates to the fragment shader.
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aTexCoord;
layout(location = 2) in vec3 aNormal;

uniform mat4 uModel;        // moves the object into the world
uniform mat4 uView;         // the camera
uniform mat4 uProjection;   // perspective
uniform mat3 uNormalMatrix; // turns the normals the same way as the object

out vec3 vPosition;
out vec3 vNormal;
out vec2 vTexCoord;

void main() {
    vec4 worldPosition = uModel * vec4(aPosition, 1.0);

    vPosition = worldPosition.xyz;
    vNormal = uNormalMatrix * aNormal;
    vTexCoord = aTexCoord;

    gl_Position = uProjection * uView * worldPosition;
}
