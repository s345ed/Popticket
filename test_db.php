<?php
// Save this as test_db.php in your popticket folder
// Access it at: http://localhost/popticket/test_db.php

$host = 'localhost';
$db_name = 'popticket_db';
$username = 'root';
$password = '';

echo "<h1>Database Connection Test</h1>";

try {
    $conn = new PDO("mysql:host=$host", $username, $password);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color:green'>✅ Connected to MySQL server successfully.</p>";
    
    $conn->exec("USE $db_name");
    echo "<p style='color:green'>✅ Database '$db_name' found and selected.</p>";
    
    $stmt = $conn->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    if (count($tables) > 0) {
        echo "<p style='color:green'>✅ Tables found: " . implode(", ", $tables) . "</p>";
    } else {
        echo "<p style='color:orange'>⚠️ Connected, but no tables found. Did you import popticket.sql?</p>";
    }
    
} catch(PDOException $e) {
    echo "<p style='color:red'>❌ Connection Failed: " . $e->getMessage() . "</p>";
    echo "<hr>";
    echo "<h3>Troubleshooting:</h3>";
    echo "<ul>";
    echo "<li>Is XAMPP MySQL running? (Check Control Panel)</li>";
    echo "<li>Did you change the root password? (Default is empty)</li>";
    echo "<li>Does the database '$db_name' exist? (Check phpMyAdmin)</li>";
    echo "</ul>";
}
?>
