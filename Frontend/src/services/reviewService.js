export function removeReview(reviews, id) {
  return reviews.filter((r) => r.id !== id);
}

export function setReviewStatus(reviews, id, status) {
  return reviews.map((r) =>
    r.id === id
      ? {
          ...r,
          status,
        }
      : r
  );
}

export function publishedFor(reviews, productId) {
  return reviews.filter((r) => r.pid === productId && r.status === 'published');
}
