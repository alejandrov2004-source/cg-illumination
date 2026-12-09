#version 300 es
precision highp float;

// Attributes
in vec3 position;
in vec2 uv;

// Uniforms
// projection 3D to 2D
uniform mat4 world;
uniform mat4 view;
uniform mat4 projection;
// height displacement
uniform vec2 ground_size;
uniform float height_scalar;
uniform sampler2D heightmap;
// material
uniform float mat_shininess;
uniform vec2 texture_scale;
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

float atHeight(vec2 tex_coord) {
    float grey = textureLod(heightmap, clamp(tex_coord, 0.0, 1.0), 0.0).r;
    return 2.0 * height_scalar * (grey - 0.5);
}

void main() {
    //Find nearby points
    vec2 UVnearbyPts = (1.0 / vec2(textureSize(heightmap, 0)));
    vec2 modelSpacePts = UVnearbyPts * ground_size;
    // Model space displacement
    vec2 uv1 = uv + vec2(UVnearbyPts.x, 0.0);
    vec2 uv2 = uv - vec2(0.0, UVnearbyPts.y);
    vec3 pos1 = vec3(position.x, position.y + atHeight(uv), position.z);
    vec3 pos2 = vec3(position.x + modelSpacePts.x, position.y + atHeight(uv1), position.z);
    vec3 pos3 = vec3(position.x, position.y + atHeight(uv2), position.z - modelSpacePts.y);

    // Get initial position of vertex (prior to height displacement)
    vec3 world_pos = (world * vec4(pos1, 1.0)).xyz;
    vec3 world_pos1 = (world * vec4(pos2, 1.0)).xyz;
    vec3 world_pos2 = (world * vec4(pos3, 1.0)).xyz;
    
    vec3 tangent = world_pos1 - world_pos;
    vec3 biTangent = world_pos2 - world_pos;
    vec3 N = normalize(cross(tangent, biTangent));
    vec3 V = normalize(camera_position - world_pos);

    // Pass diffuse and specular illumination onto the fragment shader
    diffuse_illum = vec3(0.0, 0.0, 0.0);
    specular_illum = vec3(0.0, 0.0, 0.0);
    for(int i = 0; i < 8; i++)  {
        if(i >= num_lights) {
            break;
        }
        vec3 L = normalize(light_positions[i] - world_pos);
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
    gl_Position = projection * view * vec4(world_pos, 1.0);
}
