// Server-side AgentMail adapter for BARAKA.
// Import-safe: no client is created, no network call is made, and no env var is read on import.
// Never import this file from browser code.
import { AgentMailClient } from "agentmail";

/** @typedef {import("agentmail").AgentMail.SendMessageRequest} SendMessageRequest */
/** @typedef {import("agentmail").AgentMail.ReplyToMessageRequest} ReplyToMessageRequest */
/** @typedef {import("agentmail").AgentMail.SendMessageResponse} SendMessageResponse */
/** @typedef {import("agentmail").AgentMail.MessageReceivedEvent} MessageReceivedEvent */

export class ApprovalRequiredError extends Error {
  constructor(action) {
    super(`${action} requires explicit human approval: pass { approved: true, approvedBy: "<name>" }.`);
    this.name = "ApprovalRequiredError";
  }
}

function assertApproved(approval, action) {
  if (
    !approval ||
    approval.approved !== true ||
    typeof approval.approvedBy !== "string" ||
    approval.approvedBy.trim() === ""
  ) {
    throw new ApprovalRequiredError(action);
  }
}

function senderAddress(from) {
  const raw = Array.isArray(from) ? from[0] : from;
  if (typeof raw !== "string") return "";
  const match = raw.match(/<([^<>]+)>/);
  return (match ? match[1] : raw).trim().toLowerCase();
}

export class AgentMailAdapter {
  #client;
  #inbox = null;
  #inboxPromise = null;
  #seenEventIds = new Set();
  #pendingReplies = new Map();
  #onError;

  constructor({ client, onError } = {}) {
    if (!client || !client.inboxes || !client.inboxes.messages) {
      throw new TypeError("AgentMailAdapter needs an AgentMail client.");
    }
    this.#client = client;
    this.#onError = onError;
  }

  // Creates one inbox and reuses its ID for every later call (including concurrent calls).
  async ensureInbox() {
    if (this.#inbox) return this.#inbox;
    if (!this.#inboxPromise) {
      this.#inboxPromise = Promise.resolve()
        .then(() => this.#client.inboxes.create())
        .then((inbox) => {
          if (!inbox || typeof inbox.inboxId !== "string" || inbox.inboxId.length === 0) {
            throw new Error("AgentMail inbox creation did not return an inboxId.");
          }
          this.#inbox = inbox;
          return inbox;
        })
        .catch((error) => {
          this.#inboxPromise = null;
          throw error;
        });
    }
    return this.#inboxPromise;
  }

  async getInboxId() {
    return (await this.ensureInbox()).inboxId;
  }

  // Sends a new message from this adapter's inbox. Requires explicit human approval.
  /** @param {SendMessageRequest} message @param {{ approved: boolean, approvedBy: string }} approval @returns {Promise<SendMessageResponse>} */
  async sendMessage(message, approval) {
    assertApproved(approval, "Sending a message");
    if (!message || typeof message !== "object") throw new TypeError("sendMessage needs a message object.");
    if (!message.to || (typeof message.to === "string" && message.to.trim() === "")) {
      throw new TypeError("sendMessage needs at least one recipient in 'to'.");
    }
    if (typeof message.text !== "string" && typeof message.html !== "string") {
      throw new TypeError("sendMessage needs 'text' or 'html'.");
    }
    /** @type {SendMessageRequest} */
    const request = {};
    if (message.to !== undefined) request.to = message.to;
    if (message.cc !== undefined) request.cc = message.cc;
    if (message.bcc !== undefined) request.bcc = message.bcc;
    if (message.subject !== undefined) request.subject = message.subject;
    if (message.text !== undefined) request.text = message.text;
    if (message.html !== undefined) request.html = message.html;
    if (message.labels !== undefined) request.labels = message.labels;
    if (message.replyTo !== undefined) request.replyTo = message.replyTo;

    const inboxId = await this.getInboxId();
    return this.#client.inboxes.messages.send(inboxId, request);
  }

  // Replies inside an existing thread. Requires explicit human approval.
  /** @param {{ messageId: string, text: string } | { messageId: string, html: string }} reply @param {{ approved: boolean, approvedBy: string }} approval @returns {Promise<SendMessageResponse>} */
  async replyToMessage(reply, approval) {
    assertApproved(approval, "Sending a reply");
    if (!reply || typeof reply !== "object" || typeof reply.messageId !== "string" || reply.messageId.length === 0) {
      throw new TypeError("replyToMessage needs a 'messageId'.");
    }
    if (typeof reply.text !== "string" && typeof reply.html !== "string") {
      throw new TypeError("replyToMessage needs 'text' or 'html'.");
    }
    /** @type {ReplyToMessageRequest} */
    const request = {};
    if (reply.text !== undefined) request.text = reply.text;
    if (reply.html !== undefined) request.html = reply.html;
    if (reply.cc !== undefined) request.cc = reply.cc;
    if (reply.labels !== undefined) request.labels = reply.labels;

    const inboxId = await this.getInboxId();
    return this.#client.inboxes.messages.reply(inboxId, reply.messageId, request);
  }

  // Handles an event that already arrived over the authenticated AgentMail WebSocket
  // (or a signature-verified webhook). Never call it with a raw HTTP body.
  // The event is checked before any message content is read, and only this inbox is processed.
  async acceptAuthenticatedEvent(event) {
    if (!event || typeof event !== "object" || event.type !== "event" || event.eventType !== "message.received") {
      return { accepted: false, reason: "ignored_event" };
    }
    if (typeof event.eventId !== "string" || event.eventId.length === 0) {
      return { accepted: false, reason: "invalid_event" };
    }

    const message = event.message;
    if (
      !message ||
      typeof message !== "object" ||
      typeof message.inboxId !== "string" ||
      typeof message.messageId !== "string" ||
      typeof message.threadId !== "string" ||
      typeof message.from !== "string"
    ) {
      return { accepted: false, reason: "invalid_event" };
    }

    const inbox = await this.ensureInbox();
    const ownAddresses = new Set(
      [inbox.inboxId, inbox.email]
        .filter((value) => typeof value === "string" && value.length > 0)
        .map((value) => value.toLowerCase()),
    );

    if (!ownAddresses.has(message.inboxId.toLowerCase())) {
      return { accepted: false, reason: "wrong_inbox" };
    }
    if (this.#seenEventIds.has(event.eventId)) {
      return { accepted: false, reason: "duplicate_event" };
    }

    const sender = senderAddress(message.from);
    if (sender && ownAddresses.has(sender)) {
      this.#seenEventIds.add(event.eventId);
      return { accepted: false, reason: "self_mail" };
    }

    this.#seenEventIds.add(event.eventId);

    // Sender text is untrusted data. It is stored for a human to review, never acted on.
    const pendingReply = {
      id: `pending_${event.eventId}`,
      eventId: event.eventId,
      status: "pending_approval",
      inboxId: inbox.inboxId,
      threadId: message.threadId,
      messageId: message.messageId,
      from: message.from,
      subject: typeof message.subject === "string" ? message.subject : "",
      text: typeof message.text === "string" ? message.text : "",
      untrusted: true,
      receivedAt: new Date().toISOString(),
    };
    this.#pendingReplies.set(pendingReply.id, pendingReply);
    return { accepted: true, pendingReply };
  }

  listPendingReplies() {
    return [...this.#pendingReplies.values()];
  }

  getPendingReply(id) {
    return this.#pendingReplies.get(id) ?? null;
  }

  // Connects through the SDK's authenticated WebSocket, subscribes only to this inbox
  // and only to message.received, and passes events to the verified handler above.
  // It never sends a reply automatically.
  async connectInboundWebSocket(connectArgs = {}) {
    const inbox = await this.ensureInbox();
    if (!this.#client.websockets || typeof this.#client.websockets.connect !== "function") {
      throw new Error("AgentMail client does not support WebSockets.");
    }
    const socket = await this.#client.websockets.connect(connectArgs);
    socket.on("message", (event) =>
      this.acceptAuthenticatedEvent(event).catch((error) => {
        if (typeof this.#onError === "function") this.#onError(error);
        return { accepted: false, reason: "processing_error" };
      }),
    );
    if (typeof socket.waitForOpen === "function") await socket.waitForOpen();
    socket.sendSubscribe({
      type: "subscribe",
      inboxIds: [inbox.inboxId],
      eventTypes: ["message.received"],
    });
    return socket;
  }
}

export function createAgentMailAdapter(options) {
  return new AgentMailAdapter(options);
}

// Live factory: the only place that reads AGENTMAIL_API_KEY and creates the real SDK client.
export function createLiveAgentMailAdapter(env = process.env, options = {}) {
  const apiKey = env?.AGENTMAIL_API_KEY;
  if (typeof apiKey !== "string" || apiKey.trim() === "") {
    throw new Error("AGENTMAIL_API_KEY is required in the server environment.");
  }
  const client = new AgentMailClient({ apiKey });
  return new AgentMailAdapter({ client, ...options });
}
