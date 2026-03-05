import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Book {
  _id: string;
  title: string;
  author: string;
  description: string;
  price: number;
  // UI state
  animState?: 'entering' | 'active' | 'deleting' | 'updated';
}

interface Toast {
  id: number;
  type: 'success' | 'error' | 'warning';
  message: string;
  visible: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  books: Book[] = [];
  apiUrl = 'http://localhost:3000/api/books';

  bookData = { id: '', title: '', author: '', description: '', price: '' };
  isEditing = false;

  // Toast system
  toasts: Toast[] = [];
  private toastCounter = 0;

  // Inline delete confirmation
  confirmDeleteId: string | null = null;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.getBooks();
  }

  getBooks() {
    this.http.get<Book[]>(this.apiUrl).subscribe(data => {
      this.books = data.map(b => ({ ...b, animState: 'active' }));
    });
  }

  saveBook() {
    const formData = new FormData();
    formData.append('title', this.bookData.title);
    formData.append('author', this.bookData.author);
    formData.append('description', this.bookData.description);
    formData.append('price', this.bookData.price);

    if (this.isEditing) {
      this.http.put<Book>(this.apiUrl + '/' + this.bookData.id, formData).subscribe(() => {
        // Flash updated row
        const book = this.books.find(b => b._id === this.bookData.id);
        if (book) {
          book.title = this.bookData.title;
          book.author = this.bookData.author;
          book.description = this.bookData.description;
          book.price = Number(this.bookData.price);
          book.animState = 'updated';
          setTimeout(() => { book.animState = 'active'; }, 800);
        }
        this.resetForm();
        this.showToast('success', 'Book record updated successfully.');
      });
    } else {
      const savedTitle = this.bookData.title;
      this.http.post<Book>(this.apiUrl, formData).subscribe(() => {
        // Reload from API, then animate the last row in
        this.http.get<Book[]>(this.apiUrl).subscribe(data => {
          const previous = new Set(this.books.map(b => b._id));
          this.books = data.map(b => ({
            ...b,
            animState: previous.has(b._id) ? 'active' : 'entering'
          } as Book));
          // Transition entering rows to active
          setTimeout(() => {
            this.books.forEach(b => {
              if (b.animState === 'entering') b.animState = 'active';
            });
          }, 30);
        });
        this.resetForm();
        this.showToast('success', `"${savedTitle}" added to your collection.`);
      });
    }
  }

  editBook(book: Book) {
    this.isEditing = true;
    this.confirmDeleteId = null;
    this.bookData.id = book._id;
    this.bookData.title = book.title;
    this.bookData.author = book.author;
    this.bookData.description = book.description;
    this.bookData.price = String(book.price);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Step 1: show inline confirm row
  requestDelete(id: string) {
    this.confirmDeleteId = id;
  }

  cancelDelete() {
    this.confirmDeleteId = null;
  }

  // Step 2: animate out then delete
  confirmDelete(id: string) {
    const book = this.books.find(b => b._id === id);
    if (!book) return;

    const title = book.title;
    book.animState = 'deleting';
    this.confirmDeleteId = null;

    setTimeout(() => {
      this.http.delete(this.apiUrl + '/' + id).subscribe(() => {
        this.books = this.books.filter(b => b._id !== id);
        this.showToast('warning', `"${title}" removed from collection.`);
      });
    }, 420); // wait for CSS exit animation
  }

  resetForm() {
    this.isEditing = false;
    this.confirmDeleteId = null;
    this.bookData = { id: '', title: '', author: '', description: '', price: '' };
  }

  // ===== TOAST =====
  showToast(type: 'success' | 'error' | 'warning', message: string) {
    const id = ++this.toastCounter;
    const toast: Toast = { id, type, message, visible: false };
    this.toasts.push(toast);

    // Trigger enter animation
    setTimeout(() => { toast.visible = true; }, 20);

    // Auto-dismiss after 3.5s
    setTimeout(() => {
      toast.visible = false;
      setTimeout(() => {
        this.toasts = this.toasts.filter(t => t.id !== id);
      }, 400);
    }, 3500);
  }

  dismissToast(id: number) {
    const toast = this.toasts.find(t => t.id === id);
    if (!toast) return;
    toast.visible = false;
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, 400);
  }

  // ===== STATS =====
  getUniqueAuthors(): number {
    return new Set(this.books.map(b => b.author)).size;
  }

  getTotalValue(): string {
    const total = this.books.reduce((sum, b) => sum + Number(b.price || 0), 0);
    return total.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
}
