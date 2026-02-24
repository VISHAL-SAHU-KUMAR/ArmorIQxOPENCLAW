export class IntentValidator {
  validate(intent) {
    const errors = [];
    if (!intent || typeof intent !== "object") {
      return { valid: false, errors: ["Intent is missing"] };
    }

    if (!intent.intentId || typeof intent.intentId !== "string") {
      errors.push("intentId is required");
    }
    if (!intent.userPrompt || typeof intent.userPrompt !== "string") {
      errors.push("userPrompt is required");
    }
    if (!intent.goal || typeof intent.goal !== "string") {
      errors.push("goal is required");
    }
    if (!Array.isArray(intent.requestedOperations)) {
      errors.push("requestedOperations must be an array");
    }
    if (typeof intent.confidence !== "number") {
      errors.push("confidence must be numeric");
    }
    return {
      valid: errors.length === 0,
      errors
    };
  }
}
