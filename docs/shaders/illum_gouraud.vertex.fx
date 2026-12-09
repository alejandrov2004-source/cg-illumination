#version 300 es
precision highp float;

// Attributes
in vec3 position;
in vec3 normal;
in vec2 uv;

// Uniforms
// projection 3D to 2D
uniform mat4 world;
uniform mat4 view;
uniform mat4 projection;
// material
uniform vec2 texture_scale;
uniform float mat_shininess;
uniform vec3 mat_specular;
// camera
uniform vec3 camera_position;
// lights
uniform int num_lights;
uniform vec3 light_positions[8];
uniform vec3 light_colors[8]; // Ip

// Output
out vec2 model_uv;
out vec3 diffuse_illum;
out vec3 specular_illum;

void main() {
    // World Space Normalization
    vec4 world_pos = world * vec4(position, 1.0);
    mat3 normal_mat = transpose(inverse(mat3(world)));
    vec3 N = normalize(normal_mat * normal);
    vec3 V = normalize(camera_position - world_pos.xyz);
    // Pass diffuse and specular illumination onto the fragment shader
    diffuse_illum = vec3(0.0, 0.0, 0.0);
    specular_illum = vec3(0.0, 0.0, 0.0);
    for(int i = 0; i < 8; i++){
        if(i >= num_lights) {
            break;
        }
        vec3 L = normalize(light_positions[i] - world_pos.xyz);
        float NLDotProd = max(dot(N, L), 0.0);
        diffuse_illum += light_colors[i] * NLDotProd;
        if(NLDotProd > 0.0) {
            vec3 R = normalize(2.0 * dot(N, L) * N - L);
            float RVDotProd = max(dot(R, V), 0.0);
            specular_illum += light_colors[i] * mat_specular * pow(RVDotProd, mat_shininess);
        }
    }
    // Pass vertex texcoord onto the fragment shader
    model_uv = uv * texture_scale;

    // Transform and project vertex from 3D world-space to 2D screen-space
    gl_Position = projection * view * world_pos;
}
