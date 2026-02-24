/*
  Adapter boundary for plugging this runtime into OpenClaw tool execution.
  This keeps policy enforcement independent from the execution provider.
*/
export class OpenClawAdapter {
  constructor({ openclawClient }) {
    this.openclawClient = openclawClient;
  }

  async execute(action) {
    if (!this.openclawClient) {
      throw new Error("OpenClaw client is not configured");
    }

    const mapping = {
      list_files: "filesystem.list",
      read_file: "filesystem.read",
      write_file: "filesystem.write",
      delete_file: "filesystem.delete",
      run_command: "system.exec"
    };

    const tool = mapping[action.kind];
    if (!tool) {
      throw new Error(`Unsupported action kind for OpenClaw: ${action.kind}`);
    }

    return this.openclawClient.invoke(tool, action);
  }
}
