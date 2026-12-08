import { useEffect, useMemo, useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Nav,
  Badge,
  Form,
  InputGroup,
  Modal,
  Alert,
  Spinner,
} from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../../../context/CartContext";
import { authApi } from "../ApiMethods/authApi";

const EMPTY_FORM = {
  name: "",
  category: "",
  price: "",
  image: "",
  description: "",
};

// DB la _id irukkum. Cart / links ku "id" venum, so inga maathikrom
const normalize = (p) => ({ ...p, id: p._id });

export default function Products() {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart, addToCart, removeFromCart, deleteFromCart } = useCart();

  // ---------- Data (API) ----------
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------- Add / Edit modal ----------
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = Add mode
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await authApi.get("/products");
      setProducts(data.map(normalize));
    } catch (err) {
      // 401 na interceptor login page ku anuppidum
      setError(err.response?.data?.message || "Products load aagala");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // ---------- URL query (category + search) ----------
  const queryParams = new URLSearchParams(location.search);
  const category = queryParams.get("category"); // "Mobiles" or null
  const search = queryParams.get("search") || ""; // "phone" or ""

  // Oru param maathumbodhu mathadhu apdiye irukkanum
  const buildQuery = (key, value) => {
    const params = new URLSearchParams(location.search);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const query = params.toString();
    return query ? `?${query}` : "";
  };

  // Categories ippo DB data la irundhu varum
  const categories = useMemo(
    () => [...new Set(products.map((item) => item.category).filter(Boolean))],
    [products],
  );

  const filteredProducts = products.filter((item) => {
    const matchCategory = category ? item.category === category : true;
    const matchSearch = (item.name || "")
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const handleSearch = (e) => {
    navigate(
      {
        pathname: "/products",
        search: buildQuery("search", e.target.value),
      },
      { replace: true },
    );
  };

  const getCartQuantity = (productId) =>
    cart.find((cartItem) => cartItem.id === productId)?.quantity ?? 0;

  // ---------- Modal helpers ----------
  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      category: item.category || "",
      price: item.price ?? "",
      image: item.image || "",
      description: item.description || "",
    });
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (!saving) setShowModal(false);
  };

  const handleFormChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  // ---------- CREATE / UPDATE ----------
  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const body = { ...form, price: Number(form.price) };

      if (editingId) {
        const { data } = await authApi.put(`/products/${editingId}`, body);
        setProducts((list) =>
          list.map((p) => (p.id === editingId ? normalize(data) : p)),
        );
      } else {
        const { data } = await authApi.post("/products", body);
        setProducts((list) => [normalize(data), ...list]);
      }
      setShowModal(false);
    } catch (err) {
      setFormError(err.response?.data?.message || "Save panna mudiyala");
    } finally {
      setSaving(false);
    }
  };

  // ---------- DELETE ----------
  const handleDelete = async (item) => {
    if (!window.confirm(`"${item.name}" delete pannattuma?`)) return;
    try {
      await authApi.delete(`/products/${item.id}`);
      setProducts((list) => list.filter((p) => p.id !== item.id));
      deleteFromCart(item.id); // cart la irundha adhaiyum edukkanum
    } catch (err) {
      setError(err.response?.data?.message || "Delete panna mudiyala");
    }
  };

  const customstyle = { width: "25%", minWidth: "180px", height: "32px" };

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="mb-0">
          {category ? category : "All Products"}{" "}
          <Badge bg="secondary">{filteredProducts.length}</Badge>
        </h6>
        <Button variant="success" size="sm" onClick={openAdd}>
          + Add Product
        </Button>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}{" "}
          <Button
            variant="link"
            className="p-0 align-baseline"
            onClick={loadProducts}
          >
            Retry
          </Button>
        </Alert>
      )}

      <div className="d-flex justify-content-between flex-wrap gap-2">
        {/* Category buttons */}
        <Nav variant="pills" className="mb-4 gap-2">
          <Nav.Item>
            <Nav.Link
              as={Link}
              to={`/products${buildQuery("category", "")}`}
              active={!category}
            >
              All
            </Nav.Link>
          </Nav.Item>

          {categories.map((cat) => (
            <Nav.Item key={cat}>
              <Nav.Link
                as={Link}
                to={`/products${buildQuery("category", cat)}`}
                active={category === cat}
              >
                {cat}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>

        {/* Search box */}
        <Form.Control
          type="text"
          placeholder="Search products..."
          className="mb-3"
          value={search}
          onChange={handleSearch}
          style={customstyle}
        />
      </div>

      {/* Product list */}
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" />
          <p className="text-muted mt-2 mb-0">
            Loading... (Wait for 2-3 seconds, if products not loading, check
            console for error)
          </p>
        </div>
      ) : (
        <Row>
          {filteredProducts.length === 0 ? (
            <p>Products Not Found</p>
          ) : (
            filteredProducts.map((item) => {
              const quantity = getCartQuantity(item.id);

              return (
                <Col
                  key={item.id}
                  xs={12}
                  sm={6}
                  md={4}
                  lg={3}
                  className="mb-4"
                >
                  <Card className="h-100 shadow-sm">
                    {item.image && (
                      <Card.Img
                        variant="top"
                        src={item.image}
                        alt={item.name}
                      />
                    )}
                    <Card.Body className="d-flex flex-column">
                      <Badge bg="info" className="align-self-start mb-2">
                        {item.category}
                      </Badge>
                      <Card.Title>{item.name}</Card.Title>
                      <Card.Text>₹{item.price}</Card.Text>

                      <InputGroup className="mb-2">
                        <Button
                          variant="outline-secondary"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => removeFromCart(item.id)}
                          disabled={quantity === 0}
                        >
                          −
                        </Button>
                        <Form.Control
                          type="number"
                          aria-label={`${item.name} quantity`}
                          min="0"
                          max="5"
                          value={quantity}
                          readOnly
                        />
                        <Button
                          variant="outline-secondary"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => addToCart(item)}
                          disabled={quantity === 5}
                        >
                          +
                        </Button>
                      </InputGroup>

                      <div className="d-flex gap-2 mb-2">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="flex-fill"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          className="flex-fill"
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </Button>
                      </div>

                      <Button
                        as={Link}
                        to={`/products/${item.id}`}
                        variant="dark"
                        className="mt-auto"
                      >
                        View Details
                      </Button>
                    </Card.Body>
                  </Card>
                </Col>
              );
            })
          )}
        </Row>
      )}

      {/* Add / Edit modal */}
      <Modal show={showModal} onHide={closeModal} centered>
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingId ? "Edit Product" : "Add Product"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}

            <Form.Group className="mb-3">
              <Form.Label>Name</Form.Label>
              <Form.Control
                name="name"
                value={form.name}
                onChange={handleFormChange}
                maxLength={100}
                required
              />
            </Form.Group>

            <Row>
              <Col>
                <Form.Group className="mb-3">
                  <Form.Label>Category</Form.Label>
                  <Form.Control
                    name="category"
                    list="category-options"
                    value={form.category}
                    onChange={handleFormChange}
                    placeholder="Mobiles"
                  />
                  <datalist id="category-options">
                    {categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </Form.Group>
              </Col>
              <Col>
                <Form.Group className="mb-3">
                  <Form.Label>Price (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    name="price"
                    min="0"
                    value={form.price}
                    onChange={handleFormChange}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Image URL</Form.Label>
              <Form.Control
                name="image"
                value={form.image}
                onChange={handleFormChange}
                placeholder="https://picsum.photos/400/250"
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={form.description}
                onChange={handleFormChange}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update" : "Add"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
