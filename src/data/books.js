// Grouping rules for the storefront sections. The books themselves come from
// the database through /api/books (see lib/useBooks.js), not from a file.
export const groupBooks = (allBooks) => ({
  homeBooks: {
    handpicked: allBooks.filter((b) => ['Adventure', 'Cooking', 'History', 'Mystery', 'Fantasy', 'Thriller'].includes(b.category)).slice(0, 6),
    trending: allBooks.filter((b) => ['Best Seller', 'Fiction', 'Science', 'Art & Design', 'Dystopian'].includes(b.category)).slice(0, 6),
    novels: allBooks.filter((b) => ['Novel', 'Novels', 'Story', 'Drama'].includes(b.category)).slice(0, 6),
  },
  categoryBooks: {
    story: allBooks.filter((b) => ['Novel', 'Novels', 'Story', 'Drama'].includes(b.category)),
    science: allBooks.filter((b) => b.category === 'Science' || b.category === 'Science & Cosmos'),
    bestsaller: allBooks.filter((b) => b.category === 'Best Seller' || b.badge?.includes('Best')),
    newbook: allBooks.filter((b) => b.category === 'New Releases' || b.badge?.includes('New') || b.badge?.includes('Release')),
  },
});
