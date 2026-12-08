import { useEffect, useState } from "react";
import { Container, Row, Col, Card, Button, Spinner } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../../../context/CartContext";
import { authApi } from "../ApiMethods/authApi";

export default function ProductDetails() {
  const { id } = useParams(); // Mongo _id (string)
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const { data } = await authApi.get(`/products/${id}`);
        setProduct({ ...data, id: data._id }); // cart ku "id" venum
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAddToCart = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }

  // Wrong id kuduthaa
  if (notFound || !product) {
    return (
      <Container className="py-4">
        <Card className="p-3 text-center">
          <h4>Product Not Found</h4>
        </Card>
        <Row className="d-flex justify-content-center mt-3">
          <Col sm={4} className="text-center">
            <Button as={Link} to="/products" variant="danger">
              Back to Products
            </Button>
          </Col>
        </Row>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Button
        as={Link}
        to="/products"
        variant="outline-secondary"
        className="mb-3"
      >
        ← Back to Products
      </Button>

      <Card className="shadow-sm">
        <Row className="g-0">
          <Col md={5}>
            {product.image && (
              <Card.Img
                src={product.image}
                alt={product.name}
                className="h-100 object-fit-cover"
              />
            )}
          </Col>
          <Col md={7}>
            <Card.Body>
              <Card.Title as="h3">{product.name}</Card.Title>
              <Card.Subtitle className="mb-3 text-success">
                ₹{product.price}
              </Card.Subtitle>
              <Card.Text>{product.description}</Card.Text>
              <div className="d-flex gap-2">
                <Button
                  variant={added ? "outline-success" : "success"}
                  onClick={handleAddToCart}
                >
                  {added ? "✓ Added to Cart" : "Add to Cart"}
                </Button>
                <Button
                  variant={added ? "outline-success" : "success"}
                  onClick={() => navigate("/cart")}
                >
                  Go to Cart
                </Button>
              </div>
            </Card.Body>
          </Col>
        </Row>
      </Card>
    </Container>
  );
}
