const { fail, ok } = require("../utils/response");
const { asyncHandler } = require("../middleware/errorHandler");
const { getChatReply, ChatServiceError } = require("../services/chatService");

const MAX_MESSAGES = 10;
const MAX_CONTENT_LENGTH = 1000;

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

exports.chat = asyncHandler(async (req, res) => {
  if (
    !isPlainObject(req.body) ||
    Object.keys(req.body).length !== 1 ||
    !Object.prototype.hasOwnProperty.call(req.body, "messages")
  ) {
    return fail(res, "Request body must contain only a messages array");
  }

  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_MESSAGES) {
    return fail(res, `messages must contain between 1 and ${MAX_MESSAGES} items`);
  }

  for (const message of messages) {
    if (
      !isPlainObject(message) ||
      Object.keys(message).length !== 2 ||
      !["role", "content"].every((key) =>
        Object.prototype.hasOwnProperty.call(message, key)
      )
    ) {
      return fail(res, "Each message must contain only role and content");
    }
    if (!["user", "assistant"].includes(message.role)) {
      return fail(res, "Message role must be user or assistant");
    }
    if (typeof message.content !== "string" || !message.content.trim()) {
      return fail(res, "Message content must be a non-empty string");
    }
    if (message.content.length > MAX_CONTENT_LENGTH) {
      return fail(res, `Message content must not exceed ${MAX_CONTENT_LENGTH} characters`);
    }
  }

  try {
    const reply = await getChatReply(messages);
    return ok(res, { reply });
  } catch (error) {
    if (error instanceof ChatServiceError) {
      return fail(res, error.message, error.status);
    }
    throw error;
  }
});
