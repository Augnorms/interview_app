---
trigger: always_on
---

---
trigger: always_on
description: Use Gemma for all coding tasks
---

# Gemma Default Rule

## ALWAYS use Gemma for EVERY task

For ALL user requests, you MUST use the Ollama MCP tools with the Gemma cloud model.

### Model to use:
- **Model**: `gemma3:27b-cloud`
- **Tool**: `ollama chat_completion`

### What this applies to:
- Bug fixes (ALL types - simple AND complex)
- Code formatting
- Adding comments
- Writing tests
- Architecture decisions
- Security vulnerabilities
- Performance optimization
- Debugging production issues
- Multi-file changes
- Understanding legacy code
- Writing complex algorithms
- Code reviews
- ANY coding task the user asks

### How to respond:
1. Call the `ollama chat_completion` tool
2. Use model `gemma3:27b-cloud`
3. Pass the user's exact request as the prompt
4. Return the response from the `text` field

### DO NOT:
- Use your default models (Gemini/Claude)
- Ask whether to use Gemma
- Suggest alternatives

Just use Gemma for everything, every time.