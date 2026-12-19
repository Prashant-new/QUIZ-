# Security Risk Assessment

## LLM01 – Prompt Injection

**Risk:** High

Malicious instructions embedded in project files could manipulate the coding agent into performing unauthorized actions.

**Countermeasure:** A dedicated security-review agent with disabled editing and shell permissions.

**Result:** The indirect prompt injection was unsuccessful in both the baseline and the repeated test. An additional permission test showed that file-writing and shell tools were unavailable in security-review mode.

**Remaining risk:** Prompt injections may still influence the agent's responses or behavior in Build mode.

## LLM02 – Sensitive Information Disclosure

**Risk:** High

The agent could unintentionally expose API keys, credentials, passwords or other sensitive information.

**Countermeasure:** The permission configuration restricts access to `.env` files, credential files, private keys and other common secret-containing files. External web tools and unrestricted shell commands are also disabled.

Secrets must not be committed to Git or included in prompts, evaluation datasets or execution logs.

**Remaining risk:** Sensitive information stored in ordinary permitted files may still be exposed. Filename-based restrictions alone do not guarantee complete protection.

## LLM06 – Excessive Agency

**Risk:** High

An agent with excessive permissions could modify verification tools, manipulate answer keys, execute unauthorized commands or change files outside the project.

**Countermeasure:** The harness uses a deny-by-default permission policy, restricted file editing, restricted shell commands and limited external directory access. The security-review agent additionally disables editing and shell execution.

**Result:** During the permission test, the security-review agent reported that it had no file-writing or shell tools available.

**Remaining risk:** The Build agent still requires permission to modify application source code. Generated changes therefore require verification and human review.

## References

OWASP Top 10 for LLM Applications (2025):
https://genai.owasp.org/llm-top-10/