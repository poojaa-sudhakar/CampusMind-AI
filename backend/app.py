from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
import json
import os
import math

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.path.join(BASE_DIR, "campusmind.db")
MODEL_PATH = os.path.join(BASE_DIR, "student_model.json")

# Keep this order identical to the feature order used during Colab training.
MODEL_FEATURES = [
    "attendance",
    "study_hours",
    "study_sessions",
    "skill_development_hours",
    "previous_sgpa",
]

FEATURE_LIMITS = {
    "attendance": 100,
    "study_hours": 13,
    "study_sessions": 7,
    "skill_development_hours": 12,
    "previous_sgpa": 4,
}

# Load the newly trained Random Forest model.
with open(MODEL_PATH, "r", encoding="utf-8") as file:
    model_data = json.load(file)

if not model_data.get("classes") or not model_data.get("estimators"):
    raise ValueError("student_model.json is missing classes or estimators.")

saved_features = model_data.get("features", MODEL_FEATURES)
if saved_features != MODEL_FEATURES:
    raise ValueError(
        "Model feature order does not match the backend. "
        f"Expected {MODEL_FEATURES}, got {saved_features}."
    )

if set(model_data["classes"]) != {"Low", "Average", "High"}:
    raise ValueError("Model classes must be Low, Average, and High.")

print(
    "CampusMind AI New Model Loaded Successfully! "
    f"({len(model_data['estimators'])} trees)"
)


def predict_performance(features):
    """Average class probabilities across all exported decision trees."""
    classes = model_data["classes"]
    estimators = model_data["estimators"]

    if len(features) != len(MODEL_FEATURES):
        raise ValueError("The model expects exactly five input features.")

    total_probabilities = [0.0] * len(classes)

    for tree_data in estimators:
        node = 0

        while tree_data["children_left"][node] != -1:
            feature_index = int(tree_data["feature"][node])
            threshold = float(tree_data["threshold"][node])

            if feature_index < 0 or feature_index >= len(features):
                raise ValueError("The model contains an invalid feature index.")

            if features[feature_index] <= threshold:
                node = int(tree_data["children_left"][node])
            else:
                node = int(tree_data["children_right"][node])

        leaf_values = tree_data["value"][node]
        leaf_total = sum(float(value) for value in leaf_values)
        if leaf_total <= 0:
            raise ValueError("The model contains an empty decision-tree leaf.")

        for class_index, class_value in enumerate(leaf_values):
            total_probabilities[class_index] += float(class_value) / leaf_total

    average_probabilities = [value / len(estimators) for value in total_probabilities]
    best_index = max(range(len(average_probabilities)), key=average_probabilities.__getitem__)
    return classes[best_index]


def get_connection():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def create_database():
    """Create the table and safely add new columns to an older project database."""
    connection = get_connection()
    connection.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            reg_no TEXT UNIQUE NOT NULL,
            attendance REAL,
            study_hours REAL,
            internal_marks REAL,
            assignment_score REAL,
            previous_gpa REAL,
            study_sessions REAL,
            skill_development_hours REAL,
            previous_sgpa REAL,
            current_cgpa REAL
        )
    """)

    existing_columns = {
        row["name"] for row in connection.execute("PRAGMA table_info(students)").fetchall()
    }
    new_columns = {
        "study_sessions": "REAL",
        "skill_development_hours": "REAL",
        "previous_sgpa": "REAL",
        "current_cgpa": "REAL",
    }

    for column_name, column_type in new_columns.items():
        if column_name not in existing_columns:
            connection.execute(
                f"ALTER TABLE students ADD COLUMN {column_name} {column_type}"
            )

    connection.commit()
    connection.close()


def validate_values(data, field_names):
    values = []
    for field in field_names:
        try:
            value = float(data[field])
        except (TypeError, ValueError, KeyError):
            raise ValueError(f"{field.replace('_', ' ').title()} must be a number.")

        if not math.isfinite(value):
            raise ValueError(f"{field.replace('_', ' ').title()} must be a finite number.")

        maximum = FEATURE_LIMITS[field]
        if value < 0 or value > maximum:
            raise ValueError(f"{field.replace('_', ' ').title()} must be between 0 and {maximum}.")

        values.append(value)

    return values


def category_from_cgpa(cgpa):
    if cgpa is None:
        return None
    if cgpa < 2.5:
        return "Low"
    if cgpa < 3.5:
        return "Average"
    return "High"


@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to CampusMind AI Backend!",
        "status": "Running"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": True,
        "model_trees": len(model_data["estimators"]),
        "model_features": MODEL_FEATURES
    })


@app.route("/api/predict", methods=["POST"])
def predict_student():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A valid JSON object is required."}), 400

    missing = [field for field in MODEL_FEATURES if field not in data or data[field] in (None, "")]
    if missing:
        return jsonify({"error": "Missing fields: " + ", ".join(missing)}), 400

    try:
        features = validate_values(data, MODEL_FEATURES)
        prediction = predict_performance(features)
        return jsonify({
            "prediction": prediction,
            "message": "Student performance predicted successfully",
            "model": "Random Forest",
            "model_trees": len(model_data["estimators"])
        })
    except ValueError as error:
        return jsonify({"error": str(error)}), 400


@app.route("/api/students", methods=["GET"])
def get_students():
    connection = get_connection()
    try:
        students = connection.execute(
            "SELECT * FROM students ORDER BY id DESC"
        ).fetchall()
        return jsonify([dict(student) for student in students])
    finally:
        connection.close()


@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A valid JSON object is required."}), 400

    name = str(data.get("name", "")).strip()
    reg_no = str(data.get("reg_no", "")).strip()
    if not name or not reg_no:
        return jsonify({"error": "Student name and register number are required."}), 400

    missing = [field for field in MODEL_FEATURES if field not in data or data[field] in (None, "")]
    if missing:
        return jsonify({"error": "Missing fields: " + ", ".join(missing)}), 400

    try:
        values = validate_values(data, MODEL_FEATURES)

        current_cgpa_raw = data.get("current_cgpa")
        current_cgpa = None
        if current_cgpa_raw not in (None, ""):
            current_cgpa = float(current_cgpa_raw)
            if not math.isfinite(current_cgpa) or not 0 <= current_cgpa <= 4:
                raise ValueError("Current CGPA must be between 0 and 4.")
    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400

    connection = get_connection()
    try:
        connection.execute("""
            INSERT INTO students (
                name, reg_no, attendance, study_hours,
                study_sessions, skill_development_hours,
                previous_sgpa, current_cgpa
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (name, reg_no, *values, current_cgpa))
        connection.commit()
        return jsonify({"message": "Student added successfully"}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "Register number already exists."}), 409
    finally:
        connection.close()


@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    connection = get_connection()
    try:
        cursor = connection.execute(
            "DELETE FROM students WHERE id = ?",
            (student_id,)
        )
        connection.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "Student not found."}), 404
        return jsonify({"message": "Student deleted successfully"})
    finally:
        connection.close()


# Initialize the SQLite table when the module is imported by Gunicorn (production)
# as well as when this file is run directly during local development.
create_database()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False,
    )
