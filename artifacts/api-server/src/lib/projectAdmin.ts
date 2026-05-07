import type { Project } from "@workspace/db";

export function isProjectAdmin(project: Project, userId: string): boolean {
  return project.builderId === userId || project.contractorAdminId === userId;
}
