import { useState, useEffect, useRef } from "react";
import { getUsers } from "../../services/userService";

/**
 * Debounced search-select for picking a user (assignee/reporter/etc).
 *
 * value: the currently selected user id (or null)
 * onChange: (id, userObject) => void
 */
export default function CrewUserPicker({
  value,
  onChange,
  placeholder = "Search user...",
  allowClear = true,
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const debounceRef = useRef(null);

  // Resolve selected user when editing
  useEffect(() => {
    if (!value || selectedUser?.id === value) return;

    getUsers(String(value)).then((response) => {
      const users = response.data || [];
      const match = users.find(
        (user) => String(user.id) === String(value)
      );

      if (match) {
        setSelectedUser(match);
      }
    });
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;

    clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setLoading(true);

      try {
        const response = await getUsers(query);
        setResults(response.data || []);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query, isOpen]);

  function handleSelect(user) {
    setSelectedUser(user);
    setQuery("");
    setIsOpen(false);
    onChange(user.id, user);
  }

  function handleClear() {
    setSelectedUser(null);
    setIsOpen(false);
    onChange(null, null);
  }

  return (
    <div className="crew-picker" style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 4 }}>
        <button
          type="button"
          className="crew-picker-trigger"
          onClick={() => setIsOpen((v) => !v)}
          style={{ flex: 1, textAlign: "left", padding: 8 }}
        >
          {selectedUser ? selectedUser.name : placeholder}
        </button>

        {allowClear && selectedUser && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear"
          >
            ×
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className="crew-picker-dropdown"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid #ddd",
            borderRadius: 4,
            zIndex: 10,
            maxHeight: 240,
            overflowY: "auto",
          }}
        >
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a name..."
            style={{
              width: "100%",
              padding: 8,
              boxSizing: "border-box",
            }}
          />

          {loading && (
            <div style={{ padding: 8 }}>
              Searching...
            </div>
          )}

          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
            }}
          >
            {allowClear && !query && (
              <li
                onClick={handleClear}
                style={{
                  padding: 8,
                  cursor: "pointer",
                  color: "#666",
                }}
              >
                Unassigned
              </li>
            )}

            {results.map((user) => (
              <li
                key={user.id}
                onClick={() => handleSelect(user)}
                style={{
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                {user.name}
                {user.email && (
                  <small
                    style={{
                      marginLeft: 6,
                      color: "#999",
                    }}
                  >
                    {user.email}
                  </small>
                )}
              </li>
            ))}

            {!loading && results.length === 0 && (
              <li
                style={{
                  padding: 8,
                  color: "#999",
                }}
              >
                No matches
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}