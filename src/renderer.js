import { Scene } from "@babylonjs/core/scene";
import { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
const BASE_URL = import.meta.env.BASE_URL || "/";

export function CreateFlysEyeDome(name, scene, divisions, radius, bump) {
  const goldenRatio = (1 + Math.sqrt(5.0)) / 2.0;

  const corners = [
    new Vector3(-1.0, goldenRatio, 0.0),
    new Vector3(1.0, goldenRatio, 0.0),
    new Vector3(-1.0, -goldenRatio, 0.0),
    new Vector3(1.0, -goldenRatio, 0.0),
    new Vector3(0.0, -1.0, goldenRatio),
    new Vector3(0.0, 1.0, goldenRatio),
    new Vector3(0.0, -1.0, -goldenRatio),
    new Vector3(0.0, 1.0, -goldenRatio),
    new Vector3(goldenRatio, 0.0, -1.0),
    new Vector3(goldenRatio, 0.0, 1.0),
    new Vector3(-goldenRatio, 0.0, -1.0),
    new Vector3(-goldenRatio, 0.0, 1.0),
  ];
  const vertices = [];
  for (let i = 0; i < corners.length; i++) {
    vertices.push(corners[i].normalize());
  }

  let faces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];

  for (let i = 0; i < divisions; i++) {
    const subdividedFaces = [];
    for (let faceIndex = 0; faceIndex < faces.length; faceIndex++) {
      const [a, b, c] = faces[faceIndex];

      const pointAB = Vector3.Normalize(
        Vector3.Center(vertices[a], vertices[b]),
      );
      vertices.push(pointAB);
      const midpointAB = vertices.length - 1;
      const pointBC = Vector3.Normalize(
        Vector3.Center(vertices[b], vertices[c]),
      );
      vertices.push(pointBC);
      const midpointBC = vertices.length - 1;
      const pointCA = Vector3.Normalize(
        Vector3.Center(vertices[c], vertices[a]),
      );
      vertices.push(pointCA);
      const midpointCA = vertices.length - 1;

      subdividedFaces.push([a, midpointAB, midpointCA]);
      subdividedFaces.push([midpointAB, b, midpointBC]);
      subdividedFaces.push([midpointBC, c, midpointCA]);
      subdividedFaces.push([midpointAB, midpointBC, midpointCA]);
    }
    faces = subdividedFaces;
  }
  const domeFaces = [];
  for (let i = 0; i < faces.length; i++) {
    const face = faces[i];
    const averageHeight =
      (vertices[face[0]].y + vertices[face[1]].y + vertices[face[2]].y) / 3.0;

    if (averageHeight > 0) {
      domeFaces.push(faces[i]);
    }
  }

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let nextVertextIndex = 0;

  for (let i = 0; i < domeFaces.length; i++) {
    const pointOne = vertices[domeFaces[i][0]];
    const pointTwo = vertices[domeFaces[i][1]];
    const pointThree = vertices[domeFaces[i][2]];

    const faceCenter = pointOne
      .add(pointTwo)
      .add(pointThree)
      .scale(1.0 / 3.0);
    const eyePoint = faceCenter.add(Vector3.Normalize(faceCenter).scale(bump));

    const eyeTriangles = [
      [pointOne, pointTwo, eyePoint],
      [pointTwo, pointThree, eyePoint],
      [pointThree, pointOne, eyePoint],
    ];

    for (
      let triangleIndex = 0;
      triangleIndex < eyeTriangles.length;
      triangleIndex++
    ) {
      const [cornerA, cornerB, cornerC] = eyeTriangles[triangleIndex];
      const triangleCenter = cornerA
        .add(cornerB)
        .add(cornerC)
        .scale(1.0 / 3.0);

      let surfaceNormal = Vector3.Normalize(
        Vector3.Cross(cornerB.subtract(cornerA), cornerC.subtract(cornerA)),
      );
      if (Vector3.Dot(surfaceNormal, triangleCenter) < 0.0) {
        surfaceNormal = surfaceNormal.scale(-1.0);
      }
      const corners = [cornerA, cornerB, cornerC];
      for (let cornerIndex = 0; cornerIndex < corners.length; cornerIndex++) {
        const cornerScaled = corners[cornerIndex].scale(radius);
        positions.push(cornerScaled.x);
        positions.push(cornerScaled.y);
        positions.push(cornerScaled.z);
        normals.push(surfaceNormal.x);
        normals.push(surfaceNormal.y);
        normals.push(surfaceNormal.z);
      }
      uvs.push(0.0, 0.0);
      uvs.push(1.0, 0.0);
      uvs.push(0.5, 1.0);
      indices.push(
        nextVertextIndex,
        nextVertextIndex + 1,
        nextVertextIndex + 2,
      );
      nextVertextIndex += 3;
    }
  }

  const domeMesh = new Mesh(name, scene);
  const domeVertexData = new VertexData();
  domeVertexData.positions = positions;
  domeVertexData.normals = normals;
  domeVertexData.uvs = uvs;
  domeVertexData.indices = indices;
  domeVertexData.applyToMesh(domeMesh);

  return domeMesh;
}

class Renderer {
  constructor(canvas, engine, material_callback, ground_mesh_callback) {
    this.canvas = canvas;
    this.engine = engine;
    this.scenes = [0, 1, 2].map(() => ({
      scene: new Scene(this.engine),
      background_color: new Color4(0.1, 0.1, 0.1, 1.0),
      materials: null,
      ground_subdivisions: [50, 50],
      ground_mesh: null,
      camera: null,
      ambient: new Color3(0.2, 0.2, 0.2),
      lights: [],
      models: [],
    }));
    this.active_scene = 0;
    this.active_light = 0;
    this.shading_alg = "gouraud";

    this.scenes.forEach((scene, idx) => {
      scene.materials = material_callback(scene.scene);
      scene.ground_mesh = ground_mesh_callback(
        scene.scene,
        scene.ground_subdivisions,
      );
      this["createScene" + idx](idx);
    });
  }

  createScene0(scene_idx) {
    let current_scene = this.scenes[scene_idx];
    let scene = current_scene.scene;
    let materials = current_scene.materials;
    let ground_mesh = current_scene.ground_mesh;

    // Set scene-wide / environment values
    scene.clearColor = current_scene.background_color;
    scene.ambientColor = current_scene.ambient;
    scene.useRightHandedSystem = true;

    // Create camera
    current_scene.camera = new UniversalCamera(
      "camera",
      new Vector3(0.0, 1.8, 10.0),
      scene,
    );
    current_scene.camera.setTarget(new Vector3(0.0, 1.8, 0.0));
    current_scene.camera.upVector = new Vector3(0.0, 1.0, 0.0);
    current_scene.camera.attachControl(this.canvas, true);
    current_scene.camera.fov = 35.0 * (Math.PI / 180);
    current_scene.camera.minZ = 0.1;
    current_scene.camera.maxZ = 100.0;

    // Create point light sources
    let light0 = new PointLight("light0", new Vector3(1.0, 1.0, 5.0), scene);
    light0.diffuse = new Color3(1.0, 1.0, 1.0);
    light0.specular = new Color3(1.0, 1.0, 1.0);
    current_scene.lights.push(light0);

    let light1 = new PointLight("light1", new Vector3(0.0, 3.0, 0.0), scene);
    light1.diffuse = new Color3(1.0, 1.0, 1.0);
    light1.specular = new Color3(1.0, 1.0, 1.0);
    current_scene.lights.push(light1);

    // Create ground mesh
    let white_texture = RawTexture.CreateRGBTexture(
      new Uint8Array([255, 255, 255]),
      1,
      1,
      scene,
    );
    let ground_heightmap = new Texture(
      BASE_URL + "heightmaps/default.png",
      scene,
    );
    ground_mesh.scaling = new Vector3(20.0, 1.0, 20.0);
    ground_mesh.metadata = {
      mat_color: new Color3(0.1, 0.65, 0.15),
      mat_texture: white_texture,
      mat_specular: new Color3(0.0, 0.0, 0.0),
      mat_shininess: 1,
      texture_scale: new Vector2(1.0, 1.0),
      height_scalar: 1.0,
      heightmap: ground_heightmap,
    };
    ground_mesh.material = materials["ground_" + this.shading_alg];

    // Create other models
    let sphere = CreateSphere("sphere", { segments: 32 }, scene);
    sphere.position = new Vector3(1.0, 0.5, 3.0);
    sphere.metadata = {
      mat_color: new Color3(0.1, 0.35, 0.88),
      mat_texture: white_texture,
      mat_specular: new Color3(0.8, 0.8, 0.8),
      mat_shininess: 16,
      texture_scale: new Vector2(1.0, 1.0),
    };
    sphere.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(sphere);

    let box = CreateBox("box", { width: 2, height: 1, depth: 1 }, scene);
    box.position = new Vector3(-1.0, 0.5, 2.0);
    box.metadata = {
      mat_color: new Color3(0.75, 0.15, 0.05),
      mat_texture: white_texture,
      mat_specular: new Color3(0.4, 0.4, 0.4),
      mat_shininess: 4,
      texture_scale: new Vector2(1.0, 1.0),
    };
    box.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(box);
    let flysEyeDome = CreateFlysEyeDome(
      "flysEyeDome",
      scene,
      1,
      1.5,
      0.12,
      true,
    );
    flysEyeDome.position = new Vector3(0, 2, 0);
    flysEyeDome.metadata = {
      mat_color: new Color3(0.2, 0.15, 0.05),
      mat_texture: white_texture,
      mat_specular: new Color3(0.4, 0.4, 0.4),
      mat_shininess: 4,
      texture_scale: new Vector2(1.0, 1.0),
    };
    flysEyeDome.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(flysEyeDome);

    // Animation function - called before each frame gets rendered
    scene.onBeforeRenderObservable.add(() => {
      // update models and lights here (if needed)
      // ...

      // update uniforms in shader programs
      this.updateShaderUniforms(
        scene_idx,
        materials["illum_" + this.shading_alg],
      );
      this.updateShaderUniforms(
        scene_idx,
        materials["ground_" + this.shading_alg],
      );
    });
  }

  createScene1(scene_idx) {
    let current_scene = this.scenes[scene_idx];
    let scene = current_scene.scene;
    let materials = current_scene.materials;
    let ground_mesh = current_scene.ground_mesh;

    // Set scene-wide / environment values
    scene.clearColor = current_scene.background_color;
    scene.ambientColor = current_scene.ambient;
    scene.useRightHandedSystem = true;

    current_scene.camera = new UniversalCamera(
      "camera",
      new Vector3(0.0, 1.8, 10.0),
      scene,
    );
    current_scene.camera.setTarget(new Vector3(0.0, 1.8, 0.0));
    current_scene.camera.upVector = new Vector3(0.0, 1.0, 0.0);
    current_scene.camera.attachControl(this.canvas, true);
    current_scene.camera.fov = 35.0 * (Math.PI / 180);
    current_scene.camera.minZ = 0.1;
    current_scene.camera.maxZ = 100.0;

    current_scene.camera.keysUp = [38];
    current_scene.camera.keysDown = [40];
    current_scene.camera.keysLeft = [37];
    current_scene.camera.keysRight = [39];

    let warmLeftLight = new PointLight(
      "light0",
      new Vector3(-1.5, 2.5, 2.0),
      scene,
    );
    warmLeftLight.diffuse = new Color3(1.0, 0.6, 0.45);
    warmLeftLight.specular = new Color3(1.0, 0.6, 0.45);
    current_scene.lights.push(warmLeftLight);

    let warmRightLight = new PointLight(
      "light1",
      new Vector3(1.5, 2.5, 2.0),
      scene,
    );
    warmRightLight.diffuse = new Color3(1.0, 0.6, 0.45);
    warmRightLight.specular = new Color3(1.0, 0.6, 0.45);
    current_scene.lights.push(warmRightLight);

    let redLight = new PointLight("light2", new Vector3(-1.5, 2.5, 2), scene);
    redLight.diffuse = new Color3(1.0, 0.1, 0.2);
    redLight.specular = new Color3(1.0, 0.1, 0.2);
    current_scene.lights.push(redLight);
    let ground_heightmap = new Texture(
      BASE_URL + "heightmaps/default.png",
      scene,
    );
    ground_mesh.scaling = new Vector3(20.0, 1.0, 20.0);
    ground_mesh.metadata = {
      mat_color: new Color3(1, 1, 1),
      mat_texture: new Texture(BASE_URL + "textures/Lodge.jpg", scene),
      mat_specular: new Color3(0.2, 0.5, 0.0),
      mat_shininess: 3,
      texture_scale: new Vector2(1, 1),
      height_scalar: 0.1,
      heightmap: ground_heightmap,
    };
    ground_mesh.material = materials["ground_" + this.shading_alg];
    let curtain = CreateBox(
      "curtain",
      { width: 3.0, height: 3.0, depth: 0.05 },
      scene,
    );
    curtain.position = new Vector3(-1.0, 0.5, 2.0);
    curtain.metadata = {
      mat_color: new Color3(1, 0.15, 0.05),
      mat_texture: new Texture(
        BASE_URL + "textures/curtain.PNG",
        scene,
        false,
        false,
      ),
      mat_specular: new Color3(0.4, 0.4, 0.4),
      mat_shininess: 4,
      texture_scale: new Vector2(1, 1),
    };
    curtain.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(curtain);
    let clownSphere = CreateSphere(
      "clownSphere",
      { segments: 32, diameter: 3 },
      scene,
    );
    clownSphere.position = new Vector3(1.0, 0.5, 2.0);
    clownSphere.metadata = {
      mat_color: new Color3(1, 1, 1),
      mat_texture: new Texture(
        BASE_URL + "textures/clown face.png",
        scene,
        false,
        false,
      ),
      mat_specular: new Color3(0.6, 0.4, 0.4),
      mat_shininess: 4,
      texture_scale: new Vector2(1.0, 1.0),
    };
    clownSphere.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(clownSphere);

    let durian_dome = CreateFlysEyeDome(
      "durianDome",
      scene,
      1,
      1.0,
      0.12,
      true,
    );
    durian_dome.position = new Vector3(-5, 0.0, 0.0);
    durian_dome.metadata = {
      mat_color: new Color3(1.0, 1.0, 1.0),
      mat_texture: new Texture(BASE_URL + "textures/durian.PNG", scene),
      mat_specular: new Color3(0.3, 0.3, 0.3),
      mat_shininess: 8,
      texture_scale: new Vector2(0.1, 0.1),
    };
    durian_dome.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(durian_dome);
    scene.onBeforeRenderObservable.add(() => {
      this.updateShaderUniforms(
        scene_idx,
        materials["illum_" + this.shading_alg],
      );
      this.updateShaderUniforms(
        scene_idx,
        materials["ground_" + this.shading_alg],
      );
    });
  }
  createScene2(scene_idx) {
    let current_scene = this.scenes[scene_idx];
    let scene = current_scene.scene;
    let materials = current_scene.materials;
    let ground_mesh = current_scene.ground_mesh;

    // Scene-wide values
    scene.clearColor = new Color4(0.02, 0.03, 0.06, 1.0);
    scene.ambientColor = new Color3(0.1, 0.12, 0.15);
    scene.useRightHandedSystem = true;

    // Camera
    current_scene.camera = new UniversalCamera(
      "camera",
      new Vector3(0.0, 3.0, 10.0),
      scene,
    );
    current_scene.camera.setTarget(new Vector3(0.0, 1.0, 0.0));
    current_scene.camera.upVector = new Vector3(0.0, 1.0, 0.0);
    current_scene.camera.attachControl(this.canvas, true);
    current_scene.camera.fov = 35.0 * (Math.PI / 180);
    current_scene.camera.minZ = 0.1;
    current_scene.camera.maxZ = 100.0;
    current_scene.camera.keysUp = [38];
    current_scene.camera.keysDown = [40];
    current_scene.camera.keysLeft = [37];
    current_scene.camera.keysRight = [39];

    let bluelight = new PointLight(
      "blueLight",
      new Vector3(-3.0, 3.0, 2.0),
      scene,
    );
    bluelight.diffuse = new Color3(0.2, 0.4, 0.8);
    bluelight.specular = new Color3(0.2, 0.4, 0.8);
    current_scene.lights.push(bluelight);

    let warmRightLight = new PointLight(
      "light1",
      new Vector3(1.5, 2.5, 2.0),
      scene,
    );
    warmRightLight.diffuse = new Color3(1.0, 0.6, 0.45);
    warmRightLight.specular = new Color3(1.0, 0.6, 0.45);
    current_scene.lights.push(warmRightLight);

    let white_texture = RawTexture.CreateRGBTexture(
      new Uint8Array([255, 255, 255]),
      1,
      1,
      scene,
    );
    ground_mesh.scaling = new Vector3(20.0, 1.0, 20.0);
    ground_mesh.metadata = {
      mat_color: new Color3(0.6, 0.6, 0.6),
      mat_texture: white_texture,
      mat_specular: new Color3(0.2, 0.2, 0.2),
      mat_shininess: 8,
      texture_scale: new Vector2(1.0, 1.0),
      height_scalar: 1.0,
      heightmap: new Texture(
        BASE_URL + "heightmaps/BuildingHeightMap.png",
        scene,
      ),
    };
    ground_mesh.material = materials["ground_" + this.shading_alg];
    let white_dome = CreateFlysEyeDome("whiteDome", scene, 1, 1.5, 0.12, true);
    white_dome.position = new Vector3(0.0, 0.0, 0.0);
    white_dome.scaling = new Vector3(1, 3, 1.0);
    white_dome.metadata = {
      mat_color: new Color3(1.0, 1.0, 1.0),
      mat_texture: white_texture,
      mat_specular: new Color3(0.5, 0.5, 0.5),
      mat_shininess: 16,
      texture_scale: new Vector2(1.0, 1.0),
    };
    white_dome.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(white_dome);
    // Per-frame uniform updates, same as scene 0
    scene.onBeforeRenderObservable.add(() => {
      this.updateShaderUniforms(
        scene_idx,
        materials["illum_" + this.shading_alg],
      );
      this.updateShaderUniforms(
        scene_idx,
        materials["ground_" + this.shading_alg],
      );
    });
    let sphere = CreateSphere("sphere", { segments: 32, diameter: 1.5 }, scene);
    sphere.position = new Vector3(1.0, 0.5, 3.0);
    sphere.scaling = new Vector3(3, 0.4, 0.2);
    sphere.metadata = {
      mat_color: new Color3(1, 1, 1),
      mat_texture: white_texture,
      mat_specular: new Color3(0.8, 0.8, 0.8),
      mat_shininess: 16,
      texture_scale: new Vector2(1.0, 1.0),
    };
    sphere.material = materials["illum_" + this.shading_alg];
    current_scene.models.push(sphere);
  }

  updateShaderUniforms(scene_idx, shader) {
    let current_scene = this.scenes[scene_idx];
    shader.setVector3("camera_position", current_scene.camera.position);
    shader.setColor3("ambient", current_scene.scene.ambientColor);
    shader.setInt("num_lights", current_scene.lights.length);
    let light_positions = [];
    let light_colors = [];
    current_scene.lights.forEach((light) => {
      light_positions.push(
        light.position.x,
        light.position.y,
        light.position.z,
      );
      light_colors.push(light.diffuse);
    });
    shader.setArray3("light_positions", light_positions);
    shader.setColor3Array("light_colors", light_colors);
  }

  getActiveScene() {
    return this.scenes[this.active_scene].scene;
  }

  setActiveScene(idx) {
    this.active_scene = idx;
  }

  setShadingAlgorithm(algorithm) {
    this.shading_alg = algorithm;

    this.scenes.forEach((scene) => {
      let materials = scene.materials;
      let ground_mesh = scene.ground_mesh;

      ground_mesh.material = materials["ground_" + this.shading_alg];
      scene.models.forEach((model) => {
        model.material = materials["illum_" + this.shading_alg];
      });
    });
  }

  setHeightScale(scale) {
    this.scenes.forEach((scene) => {
      let ground_mesh = scene.ground_mesh;
      ground_mesh.metadata.height_scalar = scale;
    });
  }

  setActiveLight(idx) {
    console.log(idx);
    this.active_light = idx;
  }
   moveActiveLight(deltaX, deltaY, deltaZ) {
    let current_scene = this.scenes[this.active_scene];
    let selected_light = current_scene.lights[this.active_light];
    selected_light.position.x = selected_light.position.x + deltaX;
    selected_light.position.y = selected_light.position.y + deltaY;
    selected_light.position.z = selected_light.position.z + deltaZ;
  }
}

export { Renderer };
