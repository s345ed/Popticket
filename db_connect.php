<?php
$host = 'localhost';
$db_name = 'popticket_db';
$username = 'root';
$password = ''; // Default XAMPP password is empty

try {
    $conn = new PDO("mysql:host=$host;dbname=$db_name", $username, $password);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    // Return JSON error so the frontend can display it
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => "Database Error: " . $e->getMessage()]);
    die();
}
?>
