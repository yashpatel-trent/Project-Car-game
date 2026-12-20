#version 300 es

// COIS-4480H Assignment 4: Simple race track simulator
// Simple race course simulation

// Fragment shader – determines the colour for each pixel. Then uses the sun to illuminate these pixels. 
//The sun illumination follows the Blinn-Phong model (as used in the Lighting and Shading lecture).
precision mediump float;


in vec3 vPosition;    // where this pixel is in the world
in vec3 vNormal;      // which way the surface is facing
in vec2 vTexCoord;    // only used for the road

uniform vec4 uLightPosition;    // the sun (w = 0 means it is a direction, not a point)
uniform vec3 uCameraPosition;   // where the camera is
uniform vec3 uColor;            // colour of the object
uniform float uShininess;       // how small the shiny spot is
uniform float uSpecular;        // how shiny the object is (0 = not shiny)
uniform bool uIsRoad;           // true when we are drawing the road

out vec4 fColor;

void main() {



    vec3 color = uColor;

    if (uIsRoad) {
        float along = vTexCoord.x;    // how many metres along the track
        float across = vTexCoord.y;   // 0 = left edge of the road, 1 = right edge

        // grey road
        color = vec3(0.25f, 0.22f, 0.22f);

        // yellow line on both edges
        if (across < 0.05 || across > 0.95) {
            color = vec3(1.0f, 0.88f, 0.0f);
        }

        // dashed yellow line in the middle (3 m of line, then 3 m of gap)
        if (across > 0.49 && across < 0.51) {
            if (mod(along, 6.0) < 3.0) {
                color = vec3(1.0f, 0.87f, 0.0f);
            }
        }

        // black and white squares for the start line (first 2 m of the track)
        if (along < 2.0) {
            float square = floor(along * 2.0) + floor(across * 9.0);
            if (mod(square, 2.0) == 0.0) {
                color = vec3(0.0, 0.0, 0.0);   // black
            } else {
                color = vec3(1.0f);   // white
            }
        }
    }

    // Blinn-Phong

    vec3 N = normalize(vNormal);                       // normal
    vec3 L = normalize(uLightPosition.xyz);            // direction to the sun
    vec3 E = normalize(uCameraPosition - vPosition);   // direction to the eye (camera)
    vec3 H = normalize(L + E);                         // halfway vector

    // ambient: a little light everywhere so nothing is pure black
    vec3 ambient = 0.3 * color;

    // diffuse: brighter when the surface faces the sun
    float Kd = max(dot(L, N), 0.0);
    vec3 diffuse = Kd * color;

    // specular: the shiny spot
    float Ks = pow(max(dot(N, H), 0.0), uShininess);
    vec3 specular = Ks * uSpecular * vec3(1.0, 1.0, 1.0);

    // no shiny spot if the sun is behind the surface
    if (dot(L, N) < 0.0) {
        specular = vec3(0.0, 0.0, 0.0);
    }

    fColor = vec4(ambient + diffuse + specular, 1.0);
}
