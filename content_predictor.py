
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score


class NetflixContentPredictor:

    def __init__(self, df):

        self.df = df.copy()

        self.features = [
            "release_year",
            "rating",
            "listed_in"
        ]

        self.model = None
        self.accuracy = None

        self.train_model()

    def train_model(self):

        data = self.df[
            self.features + ["type"]
        ].copy()

        data = data.dropna(subset=["type"])

        X = data[self.features]
        y = data["type"]

        numeric_features = ["release_year"]
        categorical_features = ["rating", "listed_in"]

        preprocessor = ColumnTransformer(
            transformers=[
                (
                    "numeric",
                    SimpleImputer(strategy="median"),
                    numeric_features
                ),
                (
                    "categorical",
                    Pipeline([
                        (
                            "imputer",
                            SimpleImputer(strategy="most_frequent")
                        ),
                        (
                            "encoder",
                            OneHotEncoder(handle_unknown="ignore")
                        )
                    ]),
                    categorical_features
                )
            ]
        )

        self.model = Pipeline([
            ("preprocessor", preprocessor),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=100,
                    random_state=42,
                    class_weight="balanced"
                )
            )
        ])

        if y.value_counts().min() < 2:
            raise ValueError("Not enough examples to train the model.")

        X_train, X_test, y_train, y_test = train_test_split(
            X,
            y,
            test_size=0.2,
            random_state=42,
            stratify=y
        )

        self.model.fit(X_train, y_train)

        predictions = self.model.predict(X_test)

        self.accuracy = accuracy_score(y_test, predictions)

    def predict(self, release_year, rating, genre):

        input_data = pd.DataFrame([{
            "release_year": release_year,
            "rating": rating,
            "listed_in": genre
        }])

        prediction = self.model.predict(input_data)[0]

        probabilities = self.model.predict_proba(input_data)[0]

        confidence = float(max(probabilities) * 100)

        return {
            "prediction": prediction,
            "confidence": round(confidence, 2),
            "accuracy": round(self.accuracy * 100, 2)
        }
