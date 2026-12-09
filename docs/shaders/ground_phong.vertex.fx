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
uniform vec2 texture_scale;

// Output
out vec3 model_position;
out vec3 model_normal;
out vec2 model_uv;

float atHeight(vec2 tex_coord) {
    float grey = textureLod(heightmap, clamp(tex_coord, 0.0, 1.0), 0.0).r;
    return 2.0 * height_scalar * (grey - 0.5);
}

void main() {
    // Find nearby points
    vec2 UVnearbyPts = (1.0 / vec2(textureSize(heightmap,0)));
    vec2 modelSpacePts = UVnearbyPts * ground_size;
    // Model Space Displacement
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
    // Pass vertex position onto the fragment shader
    model_position = world_pos;
    // Pass vertex normal onto the fragment shader
    model_normal = normalize(cross(tangent, biTangent));
    // Pass vertex texcoord onto the fragment shader
    model_uv = uv * texture_scale;

    // Transform and project vertex from 3D world-space to 2D screen-space
    gl_Position = projection * view * vec4(world_pos, 1.0);
}
