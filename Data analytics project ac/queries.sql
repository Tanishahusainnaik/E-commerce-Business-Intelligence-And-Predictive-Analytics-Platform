-- ============================================================
-- ShopSmart — 10 Essential SQL Queries
-- Capstone Project — Deliverable 1B
-- ============================================================
USE shopsmart;

-- ────────────────────────────────────────────────────────────
-- Q1: SELECT with WHERE and ORDER BY
--     Recent high-value completed orders from West region
-- ────────────────────────────────────────────────────────────
SELECT
    o.order_id,
    c.first_name,
    c.last_name,
    o.order_date,
    o.total_amount,
    o.payment_method
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.status = 'Completed'
  AND o.region = 'West'
  AND o.total_amount > 1000
ORDER BY o.total_amount DESC
LIMIT 20;


-- ────────────────────────────────────────────────────────────
-- Q2: Aggregations — SUM, AVG, COUNT by category
--     Revenue and order metrics per product category
-- ────────────────────────────────────────────────────────────
SELECT
    p.category,
    COUNT(DISTINCT oi.order_id)          AS total_orders,
    SUM(oi.quantity)                     AS units_sold,
    SUM(oi.quantity * oi.unit_price)     AS total_revenue,
    AVG(oi.unit_price)                   AS avg_unit_price,
    ROUND(SUM(oi.quantity * oi.unit_price) /
          (SELECT SUM(quantity * unit_price) FROM order_items) * 100, 2) AS revenue_pct
FROM order_items oi
JOIN products p ON oi.product_id = p.product_id
GROUP BY p.category
ORDER BY total_revenue DESC;


-- ────────────────────────────────────────────────────────────
-- Q3: GROUP BY for monthly revenue
--     Month-over-month revenue trend for 2023
-- ────────────────────────────────────────────────────────────
SELECT
    DATE_FORMAT(o.order_date, '%Y-%m')   AS month,
    DATE_FORMAT(o.order_date, '%b %Y')   AS month_label,
    COUNT(o.order_id)                    AS total_orders,
    SUM(o.total_amount)                  AS total_revenue,
    AVG(o.total_amount)                  AS avg_order_value,
    SUM(o.total_amount) -
        LAG(SUM(o.total_amount)) OVER (ORDER BY DATE_FORMAT(o.order_date,'%Y-%m'))
                                         AS revenue_change
FROM orders o
WHERE o.status = 'Completed'
GROUP BY DATE_FORMAT(o.order_date, '%Y-%m'), DATE_FORMAT(o.order_date, '%b %Y')
ORDER BY month;


-- ────────────────────────────────────────────────────────────
-- Q4: INNER JOIN — combine orders with products
--     Full order line-item detail with product info
-- ────────────────────────────────────────────────────────────
SELECT
    o.order_id,
    o.order_date,
    c.first_name,
    c.last_name,
    c.customer_segment,
    p.product_name,
    p.category,
    p.brand,
    oi.quantity,
    oi.unit_price,
    (oi.quantity * oi.unit_price)        AS line_total
FROM orders o
INNER JOIN customers c    ON o.customer_id  = c.customer_id
INNER JOIN order_items oi ON o.order_id     = oi.order_id
INNER JOIN products p     ON oi.product_id  = p.product_id
WHERE o.status = 'Completed'
ORDER BY o.order_date DESC, o.order_id;


-- ────────────────────────────────────────────────────────────
-- Q5: Subquery — find top customers by lifetime value
--     Customers whose spending exceeds the overall average
-- ────────────────────────────────────────────────────────────
SELECT
    c.customer_id,
    CONCAT(c.first_name, ' ', c.last_name)  AS customer_name,
    c.customer_segment,
    c.region,
    customer_totals.total_spent,
    customer_totals.order_count
FROM customers c
JOIN (
    SELECT
        customer_id,
        SUM(total_amount)   AS total_spent,
        COUNT(order_id)     AS order_count
    FROM orders
    WHERE status = 'Completed'
    GROUP BY customer_id
) AS customer_totals ON c.customer_id = customer_totals.customer_id
WHERE customer_totals.total_spent > (
    SELECT AVG(cust_avg.total)
    FROM (
        SELECT customer_id, SUM(total_amount) AS total
        FROM orders
        WHERE status = 'Completed'
        GROUP BY customer_id
    ) AS cust_avg
)
ORDER BY customer_totals.total_spent DESC
LIMIT 50;


-- ────────────────────────────────────────────────────────────
-- Q6: CASE statement — customer segmentation by spend
--     Classify all customers into spend tiers
-- ────────────────────────────────────────────────────────────
SELECT
    c.customer_id,
    CONCAT(c.first_name, ' ', c.last_name)  AS customer_name,
    c.customer_segment,
    COALESCE(spend.total_spent, 0)           AS lifetime_value,
    COALESCE(spend.order_count, 0)           AS total_orders,
    CASE
        WHEN COALESCE(spend.total_spent, 0) = 0       THEN 'Inactive'
        WHEN COALESCE(spend.total_spent, 0) < 1000    THEN 'Low Spender'
        WHEN COALESCE(spend.total_spent, 0) < 5000    THEN 'Mid Spender'
        WHEN COALESCE(spend.total_spent, 0) < 10000   THEN 'High Spender'
        ELSE                                               'Platinum'
    END AS spend_tier,
    CASE
        WHEN COALESCE(spend.order_count, 0) = 0  THEN 'Never Purchased'
        WHEN COALESCE(spend.order_count, 0) <= 2 THEN 'One-Time'
        WHEN COALESCE(spend.order_count, 0) <= 5 THEN 'Occasional'
        ELSE                                          'Loyal'
    END AS loyalty_tier
FROM customers c
LEFT JOIN (
    SELECT customer_id,
           SUM(total_amount)   AS total_spent,
           COUNT(order_id)     AS order_count
    FROM orders
    WHERE status = 'Completed'
    GROUP BY customer_id
) spend ON c.customer_id = spend.customer_id
ORDER BY lifetime_value DESC;


-- ────────────────────────────────────────────────────────────
-- Q7: Window function — ROW_NUMBER for product ranking
--     Rank products within each category by revenue
-- ────────────────────────────────────────────────────────────
SELECT
    category,
    product_name,
    brand,
    total_revenue,
    units_sold,
    ROW_NUMBER() OVER (
        PARTITION BY category ORDER BY total_revenue DESC
    ) AS rank_in_category,
    RANK() OVER (
        ORDER BY total_revenue DESC
    ) AS overall_rank,
    ROUND(total_revenue / SUM(total_revenue) OVER (PARTITION BY category) * 100, 1)
        AS pct_of_category
FROM (
    SELECT
        p.product_id,
        p.product_name,
        p.category,
        p.brand,
        SUM(oi.quantity * oi.unit_price)  AS total_revenue,
        SUM(oi.quantity)                  AS units_sold
    FROM order_items oi
    JOIN products p ON oi.product_id = p.product_id
    GROUP BY p.product_id, p.product_name, p.category, p.brand
) ranked
ORDER BY category, rank_in_category;


-- ────────────────────────────────────────────────────────────
-- Q8: RFM Analysis — Recency, Frequency, Monetary
--     Core customer analytics for churn prediction
-- ────────────────────────────────────────────────────────────
SELECT
    c.customer_id,
    CONCAT(c.first_name, ' ', c.last_name)      AS customer_name,
    c.customer_segment,
    DATEDIFF('2023-12-31', MAX(o.order_date))    AS recency_days,
    COUNT(o.order_id)                            AS frequency,
    SUM(o.total_amount)                          AS monetary_value,
    AVG(o.total_amount)                          AS avg_order_value,
    NTILE(5) OVER (ORDER BY DATEDIFF('2023-12-31', MAX(o.order_date)))
                                                 AS recency_score,
    NTILE(5) OVER (ORDER BY COUNT(o.order_id))   AS frequency_score,
    NTILE(5) OVER (ORDER BY SUM(o.total_amount)) AS monetary_score
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.status = 'Completed'
GROUP BY c.customer_id, c.first_name, c.last_name, c.customer_segment
ORDER BY monetary_value DESC;


-- ────────────────────────────────────────────────────────────
-- Q9: Regional performance comparison
--     Revenue, orders, and AOV by region
-- ────────────────────────────────────────────────────────────
SELECT
    COALESCE(o.region, 'Unknown')               AS region,
    COUNT(o.order_id)                           AS total_orders,
    COUNT(CASE WHEN o.status='Completed'  THEN 1 END) AS completed,
    COUNT(CASE WHEN o.status='Cancelled'  THEN 1 END) AS cancelled,
    COUNT(CASE WHEN o.status='Returned'   THEN 1 END) AS returned,
    ROUND(COUNT(CASE WHEN o.status='Completed' THEN 1 END) /
          COUNT(o.order_id) * 100, 1)           AS completion_rate_pct,
    SUM(CASE WHEN o.status='Completed'
        THEN o.total_amount ELSE 0 END)         AS total_revenue,
    AVG(CASE WHEN o.status='Completed'
        THEN o.total_amount END)                AS avg_order_value
FROM orders o
GROUP BY COALESCE(o.region, 'Unknown')
ORDER BY total_revenue DESC;


-- ────────────────────────────────────────────────────────────
-- Q10: A/B Test Results Summary
--      Statistical comparison of checkout variants
-- ────────────────────────────────────────────────────────────
SELECT
    variant,
    COUNT(*)                                         AS total_users,
    SUM(converted)                                   AS conversions,
    ROUND(SUM(converted) / COUNT(*) * 100, 2)        AS conversion_rate_pct,
    ROUND(AVG(CASE WHEN converted = 1
              THEN order_value END), 2)              AS avg_order_value_converted,
    ROUND(AVG(CASE WHEN converted = 1
              THEN time_to_conversion_minutes END), 1) AS avg_time_to_convert_mins,
    COUNT(CASE WHEN device_type = 'Mobile' THEN 1 END) AS mobile_users,
    COUNT(CASE WHEN device_type = 'Desktop' THEN 1 END) AS desktop_users,
    ROUND(SUM(CASE WHEN converted=1 THEN order_value ELSE 0 END)
          / COUNT(*), 2)                             AS revenue_per_user
FROM ab_test_data
GROUP BY variant
ORDER BY variant;
