
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import linear_kernel


class NetflixRecommender:

    def __init__(self, df):
        self.df = df.copy().fillna("")

        features = [
            "type",
            "listed_in",
            "description",
            "director",
            "cast",
            "country"
        ]

        for column in features:
            if column not in self.df.columns:
                self.df[column] = ""

        self.df["title"] = self.df["title"].astype(str)

        self.content = self.df[features].astype(str).agg(
            " ".join, axis=1
        )

        self.vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=5000
        )

        self.tfidf_matrix = self.vectorizer.fit_transform(
            self.content
        )

    def recommend(self, title, limit=10):

        matches = self.df[
            self.df["title"].str.lower() == title.strip().lower()
        ]

        if matches.empty:
            return []

        index = matches.index[0]
        position = self.df.index.get_loc(index)

        similarity = linear_kernel(
            self.tfidf_matrix[position],
            self.tfidf_matrix
        ).flatten()

        similar_indices = similarity.argsort()[::-1]

        results = []

        for i in similar_indices:
            if i == position:
                continue

            movie = self.df.iloc[i]

            results.append({
                "title": movie["title"],
                "type": movie["type"],
                "release_year": str(movie["release_year"]),
                "rating": movie["rating"],
                "genre": movie["listed_in"],
                "similarity": round(float(similarity[i]), 3)
            })

            if len(results) >= limit:
                break

        return results
