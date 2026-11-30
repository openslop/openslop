import type { ProviderContract } from "../base";
import type { AgentModel } from "./agent-model";

export interface LLMProvider extends ProviderContract {
	agentModel(modelId: string): AgentModel;
}
