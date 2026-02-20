<?php
session_start();
require_once 'db_connect.php';

header('Content-Type: application/json');

$action = $_POST['action'] ?? '';

if ($action === 'book') {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(['success' => false, 'message' => 'Please login first']);
        exit;
    }

    $userId = $_SESSION['user_id'];
    $movie = $_POST['movie'];
    $hall = $_POST['hall'];
    $time = $_POST['time'];
    $seats = json_decode($_POST['seats'], true); // Array of seat objects {id, price}

    try {
        $conn->beginTransaction();

        foreach ($seats as $seat) {
            // Check availability
            $stmt = $conn->prepare("SELECT id FROM bookings WHERE movie_title = ? AND hall_name = ? AND show_time = ? AND seat_number = ?");
            $stmt->execute([$movie, $hall, $time, $seat['id']]);
            if ($stmt->fetch()) {
                throw new Exception("Seat " . $seat['id'] . " is already booked");
            }

            // Book seat
            $stmt = $conn->prepare("INSERT INTO bookings (user_id, movie_title, hall_name, show_time, seat_number, price) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$userId, $movie, $hall, $time, $seat['id'], $seat['price']]);
        }

        $conn->commit();
        echo json_encode(['success' => true, 'message' => 'Booking confirmed!']);
    } catch (Exception $e) {
        $conn->rollBack();
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
} elseif ($action === 'get_occupied') {
    $movie = $_POST['movie'];
    $hall = $_POST['hall'];
    $time = $_POST['time'];

    $stmt = $conn->prepare("SELECT seat_number FROM bookings WHERE movie_title = ? AND hall_name = ? AND show_time = ?");
    $stmt->execute([$movie, $hall, $time]);
    $seats = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo json_encode(['seats' => $seats]);
}
?>
