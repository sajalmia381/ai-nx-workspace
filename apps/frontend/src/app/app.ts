import { Component, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface SummaryResult {
  title: string;
  details: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  selectedFile = signal<File | null>(null);
  loading = signal(false);
  result = signal<SummaryResult | null>(null);
  error = signal<string | null>(null);

  constructor(private http: HttpClient) {}

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedFile.set(file);
    this.result.set(null);
    this.error.set(null);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files[0] ?? null;
    this.selectedFile.set(file);
    this.result.set(null);
    this.error.set(null);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  upload() {
    const file = this.selectedFile();
    if (!file) return;

    const form = new FormData();
    form.append('file', file);

    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);

    this.http.post<{ status: number; data: SummaryResult }>('/api/doc/ai', form).subscribe({
      next: (res) => {
        this.result.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message ?? 'Something went wrong.');
        this.loading.set(false);
      },
    });
  }

  reset() {
    this.selectedFile.set(null);
    this.result.set(null);
    this.error.set(null);
  }
}
