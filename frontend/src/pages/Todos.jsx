import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";

export default function Todos() {
  const navigate = useNavigate();
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState("");

  async function load() {
    const { data } = await client.get("/todos");
    setTodos(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addTodo(e) {
    e.preventDefault();
    if (!text.trim()) return;
    await client.post("/todos", { text });
    setText("");
    load();
  }

  async function toggle(todo) {
    await client.put(`/todos/${todo.id}`, { completed: !todo.completed });
    load();
  }

  async function saveEdit(id) {
    await client.put(`/todos/${id}`, { text: editText });
    setEditId(null);
    load();
  }

  async function remove(id) {
    await client.delete(`/todos/${id}`);
    load();
  }

  function logout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  const visible = todos.filter((t) =>
    filter === "completed" ? t.completed : filter === "active" ? !t.completed : true
  );

  return (
    <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h1>Todo List</h1>
        <button onClick={logout}>Logout</button>
      </div>

      <form onSubmit={addTodo} style={{ marginBottom: 12 }}>
        <input
          placeholder="Todo baru..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ padding: 6, width: "70%" }}
        />
        <button type="submit" style={{ padding: "6px 12px" }}>
          Tambah
        </button>
      </form>

      <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ marginBottom: 12 }}>
        <option value="all">Semua</option>
        <option value="completed">Completed</option>
        <option value="active">Not Completed</option>
      </select>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {visible.map((todo) => (
          <li key={todo.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <input type="checkbox" checked={todo.completed} onChange={() => toggle(todo)} />
            {editId === todo.id ? (
              <>
                <input value={editText} onChange={(e) => setEditText(e.target.value)} style={{ padding: 4 }} />
                <button onClick={() => saveEdit(todo.id)}>Save</button>
                <button onClick={() => setEditId(null)}>Cancel</button>
              </>
            ) : (
              <>
                <span style={{ flex: 1, textDecoration: todo.completed ? "line-through" : "none" }}>
                  {todo.text}
                </span>
                <button onClick={() => { setEditId(todo.id); setEditText(todo.text); }}>Edit</button>
                <button onClick={() => remove(todo.id)}>Delete</button>
              </>
            )}
          </li>
        ))}
        {visible.length === 0 && <li style={{ color: "#888" }}>Tidak ada todo</li>}
      </ul>
    </div>
  );
}
