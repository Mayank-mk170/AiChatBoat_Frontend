import { useState } from "react";

import {
  Bot,
  Plus,
  MessageSquare,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
  Search,
  X,
  Pencil,
  Check,
  Archive,
} from "lucide-react";

export default function ChatSidebar({
  conversations,
  activeConversation,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onRenameConversation,
  onLogout,
  loading,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [renameError, setRenameError] = useState("");

  const filteredConversations = conversations.filter((conversation) =>
    (conversation.title || "New Chat")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  );

  const startEditing = (conversation) => {
    setEditingId(conversation.id);
    setEditedTitle(conversation.title || "");
    setRenameError("");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditedTitle("");
    setRenameError("");
  };

  const saveRename = async (conversationId) => {
    const title = editedTitle.trim();

    if (!title) {
      setRenameError("Title cannot be empty.");
      return;
    }

    if (title.length > 100) {
      setRenameError("Title cannot exceed 100 characters.");
      return;
    }

    try {
      setRenameError("");

      await onRenameConversation(conversationId, title);

      cancelEditing();
    } catch (error) {
      setRenameError(error.message || "Unable to rename conversation.");
    }
  };

  const handleRenameKeyDown = (event, conversationId) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveRename(conversationId);
    }

    if (event.key === "Escape") {
      cancelEditing();
    }
  };

  return (
    <aside className={`chat-sidebar ${collapsed ? "collapsed" : ""}`}>

      {/* SIDEBAR HEADER */}
      <div className="sidebar-top">
        {!collapsed && (
          <div className="sidebar-brand">
            <Bot size={26} />
            <span>
              Nova<span className="gradient-text">AI</span>
            </span>
          </div>
        )}

        <button
          className="icon-button"
          onClick={() => setCollapsed(!collapsed)}
          title="Toggle sidebar"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
      </div>

      {/* NEW CHAT */}
      <button
        className="new-chat-button"
        onClick={onNewChat}
        title="New Chat"
      >
        <Plus size={19} />
        {!collapsed && <span>New Chat</span>}
      </button>

      {/* CONVERSATION LIST */}
      {!collapsed && (
        <div className="conversation-list">

          <p className="sidebar-label">
            YOUR CONVERSATIONS
          </p>

          {/* SEARCH */}
          <div className="conversation-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search conversations"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* RESULTS */}
          {loading ? (
            <p className="sidebar-empty">
              Loading conversations...
            </p>
          ) : filteredConversations.length === 0 ? (
            <p className="sidebar-empty">
              {searchQuery
                ? "No matching conversations found."
                : "Your conversations will appear here."}
            </p>
          ) : (
            filteredConversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`conversation-item ${
                  activeConversation?.id === conversation.id
                    ? "active"
                    : ""
                }`}
              >
                {/* RENAME MODE */}
                {editingId === conversation.id ? (
                  <div className="conversation-edit-container">
                    <input
                      type="text"
                      className="conversation-rename-input"
                      value={editedTitle}
                      maxLength={100}
                      autoFocus
                      onChange={(event) =>
                        setEditedTitle(event.target.value)
                      }
                      onKeyDown={(event) =>
                        handleRenameKeyDown(event, conversation.id)
                      }
                    />

                    <div className="conversation-edit-actions">
                      <button
                        type="button"
                        onClick={() => saveRename(conversation.id)}
                        title="Save title"
                        aria-label="Save title"
                      >
                        <Check size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={cancelEditing}
                        title="Cancel editing"
                        aria-label="Cancel editing"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    {renameError && (
                      <p className="conversation-rename-error">
                        {renameError}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {/* SELECT CONVERSATION */}
                    <button
                      className="conversation-select"
                      onClick={() => onSelectConversation(conversation)}
                      title={conversation.title}
                    >
                      <MessageSquare size={17} />

                      <span>
                        {conversation.title || "New Chat"}
                      </span>
                    </button>

                    {/* ACTIONS */}
                    <div className="conversation-actions">

                      <button
                        className="conversation-rename"
                        onClick={() => startEditing(conversation)}
                        title="Rename conversation"
                        aria-label={`Rename ${conversation.title || "conversation"}`}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        className="conversation-delete"
                        onClick={() =>
                          onDeleteConversation(conversation.id)
                        }
                        title="Delete conversation"
                        aria-label={`Delete ${conversation.title || "conversation"}`}
                      >
                        <Trash2 size={15} />
                      </button>

                    </div>
                  </>
                )}
              </div>
            ))
          )}

        </div>
      )}

      {/* SIDEBAR FOOTER */}
      <div className="sidebar-bottom">
        <button
          className="logout-button"
          onClick={onLogout}
          title="Logout"
        >
          <LogOut size={19} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

    </aside>
  );
}