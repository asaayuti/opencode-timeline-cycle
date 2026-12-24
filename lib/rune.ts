function mcpText(result) {
  if (!result || !Array.isArray(result.content)) return ""
  return result.content
    .filter((part) => part && part.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim()
}

export function unwrapRuneResponse(response) {
  if (!response || !response.ok) {
    const message =
      (response && response.error) ||
      (response &&
        response.json &&
        (response.json.message || response.json.error)) ||
      "HTTP " + String(response && response.status)
    const err = new Error(message)
    if (response && typeof response.status === "number") err.status = response.status
    throw err
  }

  let body = response.json
  if (body === null || body === undefined || typeof body === "string") {
    const raw = typeof body === "string" ? body : response.text
    if (!raw) throw new Error("Empty response")
    body = JSON.parse(raw)
  }
  if (body && typeof body === "object" && "data" in body && "location" in body) {
    body = body.data
  }
  if (!body || typeof body !== "object") throw new Error("Unexpected response")

  if (body.isError) {
    throw new Error(mcpText(body) || "Rune MCP call failed")
  }

  const text = mcpText(body)
  if (text) {
    try {
      return JSON.parse(text)
    } catch (_) {
      return text
    }
  }
  if (body.structuredContent !== undefined) return body.structuredContent
  return null
}

export function isRetryableRuneError(err) {
  const status = err && typeof err.status === "number" ? err.status : 0
  if (status === 403 || status === 404) return true
  const message = String((err && err.message) || err)
  return /has no tool .* its app can call/i.test(message) || /session not found/i.test(message)
}

export async function callRune(Server, target, name, args) {
  const session = target.session
  const directory = target.directory
  const options = {
    ...(session.serverId ? { server: session.serverId } : {}),
    ...(directory
      ? {
          directory,
          headers: { "x-opencode-directory": encodeURIComponent(directory) },
        }
      : {}),
  }
  const response = await Server.RequestAsync(
    "POST",
    "/api/experimental/mcp/rune/app/call",
    {
      sessionID: session.id,
      name: name,
      arguments: args,
    },
    options
  )
  return unwrapRuneResponse(response)
}
