/* One small "online shop" database used by every lesson. Deterministic so answers can be checked.
   Product 13 has never been ordered, so “what was never sold?” has an answer.
   employees, logins and signups are used by the interview-pattern lessons (content3.js). */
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
 (12,'Yoga Mat','Fitness',29.00,70),
 (13,'Umbrella','Travel',19.00,35);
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
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept TEXT NOT NULL, salary INTEGER, manager_id INTEGER REFERENCES employees(id));
INSERT INTO employees VALUES
 (1,'Maya','Management',9500,NULL),(2,'Omar','Engineering',7800,1),(3,'Nina','Sales',6900,1),
 (4,'Raj','Engineering',7800,2),(5,'Sara','Engineering',8200,2),(6,'Tom','Engineering',5600,2),
 (7,'Uma','Sales',6900,3),(8,'Victor','Sales',4800,3),(9,'Wei','Support',4200,3),
 (10,'Xenia','Support',NULL,9),(11,'Yusuf','Engineering',5600,5),(12,'Zoe','Sales',4800,7);
CREATE TABLE logins (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), day DATE NOT NULL);
INSERT INTO logins VALUES
 (1,1,'2024-05-01'),(2,1,'2024-05-02'),(3,1,'2024-05-03'),(4,1,'2024-05-03'),(5,1,'2024-05-05'),(6,1,'2024-05-06'),
 (7,2,'2024-05-01'),(8,2,'2024-05-03'),(9,2,'2024-05-04'),(10,2,'2024-05-05'),(11,2,'2024-05-06'),
 (12,4,'2024-05-02'),(13,8,'2024-05-04'),(14,8,'2024-05-05');
CREATE TABLE signups (id INTEGER PRIMARY KEY, email TEXT NOT NULL, created DATE NOT NULL);
INSERT INTO signups VALUES
 (1,'asha@mail.com','2024-01-02'),(2,'ben@mail.com','2024-01-03'),(3,'asha@mail.com','2024-02-10'),
 (4,'chen@mail.com','2024-02-11'),(5,'ben@mail.com','2024-03-01'),(6,'ben@mail.com','2024-03-09');
`;
