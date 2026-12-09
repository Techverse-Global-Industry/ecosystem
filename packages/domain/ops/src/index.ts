/**
 * @techverse/domain-ops — planning (plans/tasks) and record-attached comments.
 * This file is the ONLY public entry point of the package.
 */
export * as policies from "./policies.ts";
export {
  listComments,
  addComment,
  planningBoard,
  getTask,
  createTask,
  moveTask,
  assignTask,
} from "./service.ts";
export { TASK_STATUSES, COMMENT_TARGETS, TaskInput, OpsError, canMoveTask } from "./model.ts";
