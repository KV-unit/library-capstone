// Shows a rating as stars, for example 4 shows as ★★★★☆. Display only.
export default function StarRating({ value }) {
  const filled = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(filled)}
      {'☆'.repeat(5 - filled)}
    </span>
  );
}