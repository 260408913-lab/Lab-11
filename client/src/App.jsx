import { useEffect, useState } from "react";
import { api, setToken } from "./api";

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [genreFilter, setGenreFilter] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorCountry, setAuthorCountry] = useState("");
  const [title, setTitle] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [genre, setGenre] = useState("");
  const [rating, setRating] = useState("5");
  const [tagsInput, setTagsInput] = useState("");
  const [adminSummary, setAdminSummary] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function loadWorkspace(currentUser, activeGenre = genreFilter) {
    setError("");
    const [authorList, bookList] = await Promise.all([
      api.getAuthors(),
      api.getBooks(activeGenre),
    ]);
    setAuthors(authorList);
    setBooks(bookList);
    if (!authorId && authorList.length > 0) {
      setAuthorId(authorList[0].id);
    }
    if (currentUser?.role === "admin") {
      const summary = await api.getAdminSummary();
      setAdminSummary(summary);
    } else {
      setAdminSummary(null);
    }
  }

  useEffect(() => {
    const existingToken = localStorage.getItem("token");
    if (!existingToken) return;
    api
      .me()
      .then(async ({ user: meUser }) => {
        setUser(meUser);
        await loadWorkspace(meUser);
      })
      .catch(() => {
        setToken("");
        setUser(null);
      });
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError("");
    setStatus("");
    try {
      const fn = authMode === "login" ? api.login : api.register;
      const { token, user: authedUser } = await fn({ email, password });
      setToken(token);
      setUser(authedUser);
      setPassword("");
      await loadWorkspace(authedUser);
      setStatus(`Signed in as ${authedUser.email}`);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    setToken("");
    setUser(null);
    setAuthors([]);
    setBooks([]);
    setAdminSummary(null);
    setStatus("Logged out");
  }

  async function handleCreateAuthor(e) {
    e.preventDefault();
    setError("");
    setStatus("");
    try {
      const created = await api.createAuthor({
        name: authorName,
        country: authorCountry || undefined,
      });
      setAuthorName("");
      setAuthorCountry("");
      await loadWorkspace(user);
      setAuthorId(created.id);
      setStatus(`Added author "${created.name}"`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateBook(e) {
    e.preventDefault();
    setError("");
    setStatus("");
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const created = await api.createBook({
        title,
        author: authorId,
        genre: genre || undefined,
        rating: rating ? Number(rating) : undefined,
        tags,
      });
      setTitle("");
      setGenre("");
      setTagsInput("");
      await loadWorkspace(user);
      setStatus(`Added book "${created.title}"`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteBook(id) {
    setError("");
    setStatus("");
    try {
      await api.deleteBook(id);
      await loadWorkspace(user);
      setStatus("Deleted book");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGenreChange(nextGenre) {
    setGenreFilter(nextGenre);
    if (!user) return;
    try {
      const list = await api.getBooks(nextGenre);
      setBooks(list);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main style={{ maxWidth: 860, margin: "2rem auto", fontFamily: "sans-serif", padding: "0 1rem" }}>
      <h1>Reading List</h1>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {status && <p style={{ color: "seagreen" }}>{status}</p>}

      {!user ? (
        <section>
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            <button type="button" onClick={() => setAuthMode("login")}>
              Login
            </button>
            <button type="button" onClick={() => setAuthMode("register")}>
              Register
            </button>
          </div>
          <form onSubmit={handleAuthSubmit} style={{ display: "grid", gap: "0.75rem", maxWidth: 360 }}>
            <h2>{authMode === "login" ? "Login" : "Register"}</h2>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">{authMode === "login" ? "Sign In" : "Create Account"}</button>
          </form>
        </section>
      ) : (
        <div>
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <strong>{user.email}</strong> ({user.role})
            </div>
            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </header>

          {adminSummary && (
            <section style={{ marginTop: "1rem", padding: "0.75rem", border: "1px solid #ccc" }}>
              <h3>Admin Summary</h3>
              <p>
                Users: {adminSummary.usersCount} | Authors: {adminSummary.authorsCount} | Books:{" "}
                {adminSummary.booksCount}
              </p>
            </section>
          )}

          <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginTop: "1.5rem" }}>
            <form onSubmit={handleCreateAuthor} style={{ display: "grid", gap: "0.5rem" }}>
              <h3>Add Author</h3>
              <input
                placeholder="Author name"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                required
              />
              <input
                placeholder="Country (optional)"
                value={authorCountry}
                onChange={(e) => setAuthorCountry(e.target.value)}
              />
              <button type="submit">Add Author</button>
            </form>

            <form onSubmit={handleCreateBook} style={{ display: "grid", gap: "0.5rem" }}>
              <h3>Add Book</h3>
              <input
                placeholder="Book title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <select value={authorId} onChange={(e) => setAuthorId(e.target.value)} required>
                <option value="">Select author</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <input
                placeholder="Genre (e.g. Sci-Fi)"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
              />
              <input
                type="number"
                min="1"
                max="5"
                placeholder="Rating (1-5)"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              />
              <input
                placeholder="Tags (comma-separated)"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
              <button type="submit">Add Book</button>
            </form>
          </section>

          <section style={{ marginTop: "2rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <h3>Books</h3>
              <input
                placeholder="Filter by genre"
                value={genreFilter}
                onChange={(e) => handleGenreChange(e.target.value)}
              />
            </div>
            <ul>
              {books.map((book) => (
                <li key={book.id} style={{ marginBottom: "0.5rem" }}>
                  <strong>{book.title}</strong> by {book.author?.name || "Unknown"}
                  {book.genre ? ` [${book.genre}]` : ""}
                  {book.rating ? ` — ${book.rating}/5` : ""}
                  {user.role === "admin" && book.owner?.email ? ` (owner: ${book.owner.email})` : ""}{" "}
                  <button type="button" onClick={() => handleDeleteBook(book.id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}