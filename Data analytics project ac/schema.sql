-- ============================================================
-- ShopSmart E-Commerce Database Schema
-- Capstone Project — Deliverable 1B
-- ============================================================

CREATE DATABASE IF NOT EXISTS shopsmart;
USE shopsmart;

-- ── Table 1: customers ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
    customer_id       INT           PRIMARY KEY,
    first_name        VARCHAR(50)   NOT NULL,
    last_name         VARCHAR(50)   NOT NULL,
    email             VARCHAR(100)  NOT NULL UNIQUE,
    registration_date DATE          NOT NULL,
    region            VARCHAR(20),
    customer_segment  ENUM('Occasional','Regular','VIP') NOT NULL
);

-- ── Table 2: products ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    product_id      INT            PRIMARY KEY,
    product_name    VARCHAR(100)   NOT NULL,
    category        VARCHAR(50)    NOT NULL,
    brand           VARCHAR(50)    NOT NULL,
    price           DECIMAL(10,2)  NOT NULL,
    cost            DECIMAL(10,2)  NOT NULL,
    profit_margin   DECIMAL(5,2)
);

-- ── Table 3: orders ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
    order_id        INT            PRIMARY KEY,
    customer_id     INT            NOT NULL,
    order_date      DATE           NOT NULL,
    total_amount    DECIMAL(10,2)  NOT NULL,
    status          ENUM('Completed','Cancelled','Returned') NOT NULL,
    region          VARCHAR(20),
    payment_method  VARCHAR(30),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- ── Table 4: order_items ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id   INT            PRIMARY KEY,
    order_id        INT            NOT NULL,
    product_id      INT            NOT NULL,
    quantity        INT            NOT NULL DEFAULT 1,
    unit_price      DECIMAL(10,2)  NOT NULL,
    FOREIGN KEY (order_id)   REFERENCES orders(order_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

-- ── Table 5: ab_test_data ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS ab_test_data (
    customer_id                  INT           NOT NULL,
    variant                      ENUM('Control','Variant') NOT NULL,
    assignment_date              DATE          NOT NULL,
    converted                    TINYINT(1)    NOT NULL DEFAULT 0,
    conversion_date              DATE,
    time_to_conversion_minutes   DECIMAL(10,2),
    order_value                  DECIMAL(10,2),
    device_type                  VARCHAR(20),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- ── Indexes for performance ───────────────────────────────────
CREATE INDEX idx_orders_customer    ON orders(customer_id);
CREATE INDEX idx_orders_date        ON orders(order_date);
CREATE INDEX idx_orders_status      ON orders(status);
CREATE INDEX idx_order_items_order  ON order_items(order_id);
CREATE INDEX idx_order_items_prod   ON order_items(product_id);
CREATE INDEX idx_products_category  ON products(category);
CREATE INDEX idx_customers_segment  ON customers(customer_segment);
CREATE INDEX idx_ab_variant         ON ab_test_data(variant);
