/* One small "online shop" database used by every lesson. Deterministic so answers can be checked. */
export const SEED = `
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, city TEXT, joined DATE, vip INTEGER DEFAULT 0);
INSERT INTO customers VALUES
 (1,'Asha Rao','asha@mail.com','Pune','2023-01-15',1),
 (2,'Ben Carter','ben@mail.com','London','2023-02-03',0),
 (3,'Chen Wei','chen@mail.com','Singapore','2023-02-20',0),
 (4,'Diya Shah','diya@mail.com','Pune','2023-03-11',1),
 (5,'Eli Cohen','eli@mail.com','Tel Aviv','2023-04-02',0),
 (6,'Fatima Noor','fatima@mail.com','Dubai','2023-05-19',0),
 (7,'Gabe Silva','gabe@mail.com','London','2023-06-01',0),
 (8,'Hana Kim','hana@mail.com','Seoul','2023-07-23',1),
 (9,'Ivan Petrov',NULL,'Berlin','2023-08-14',0),
 (10,'Jia Li','jia@mail.com','Singapore','2023-09-30',0),
 (11,'Kofi Mensah','kofi@mail.com','Accra','2023-10-12',0),
 (12,'Lena Berg','lena@mail.com','Berlin','2023-11-05',0);
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL, stock INTEGER NOT NULL);
INSERT INTO products VALUES
 (1,'Laptop','Electronics',899.00,15),
 (2,'Headphones','Electronics',59.90,120),
 (3,'Phone','Electronics',599.00,40),
 (4,'Desk Lamp','Home',24.50,80),
 (5,'Coffee Mug','Home',9.00,300),
 (6,'Backpack','Travel',49.00,60),
 (7,'Water Bottle','Travel',15.00,200),
 (8,'Notebook','Office',4.50,500),
 (9,'Pen Pack','Office',6.00,0),
 (10,'Monitor','Electronics',229.00,25),
 (11,'Chair','Home',149.00,18),
 (12,'Yoga Mat','Fitness',29.00,70);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), order_date DATE NOT NULL, status TEXT NOT NULL);
INSERT INTO orders VALUES
 (1,1,'2024-01-05','delivered'),(2,1,'2024-02-14','delivered'),(3,2,'2024-01-20','delivered'),
 (4,3,'2024-02-02','cancelled'),(5,4,'2024-02-10','delivered'),(6,4,'2024-03-01','shipped'),
 (7,5,'2024-03-05','delivered'),(8,6,'2024-03-09','pending'),(9,8,'2024-03-15','delivered'),
 (10,8,'2024-03-21','shipped'),(11,1,'2024-04-02','pending'),(12,2,'2024-04-08','delivered'),
 (13,10,'2024-04-12','delivered'),(14,3,'2024-04-18','delivered'),(15,4,'2024-05-01','delivered');
CREATE TABLE order_items (order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), qty INTEGER NOT NULL, PRIMARY KEY (order_id, product_id));
INSERT INTO order_items VALUES
 (1,1,1),(1,2,1),(2,5,4),(3,3,1),(4,10,1),(5,6,1),(5,7,2),(6,4,2),(6,11,1),(7,8,10),(7,9,3),
 (8,2,2),(9,1,1),(9,12,1),(10,5,2),(11,10,2),(12,7,3),(13,8,5),(14,3,1),(14,2,1),(15,11,2),(15,4,1);
`;
