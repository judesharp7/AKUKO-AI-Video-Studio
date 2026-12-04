export const SCENE_GENERATION_TASK_ID = "scene-generation";

export interface SceneGenerationTaskPayload {
  userId: string;
  projectId: string;
  sceneId: string;
  runId: string;
}
