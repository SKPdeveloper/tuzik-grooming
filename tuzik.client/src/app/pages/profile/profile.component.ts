import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../services/api.service';
import { User, Pet, Appointment, Client, PetType, PetSize, PetGender, AppointmentStatus } from '../../models';

// Інтерфейс для результату розпізнавання породи (серверний API)
interface BreedPrediction {
  breed: string;
  confidence: number;
  petType: 'dog' | 'cat' | 'unknown';
}

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
  providers: [MessageService],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  client: Client | null = null;
  pets: Pet[] = [];
  appointments: Appointment[] = [];

  AppointmentStatus = AppointmentStatus;
  activeTab = 0;
  loading = true;

  // Діалог улюбленця
  petDialogVisible = false;
  editingPet: Pet | null = null;
  petForm = {
    name: '',
    type: PetType.Dog,
    breed: '',
    age: null as number | null,
    weight: null as number | null,
    size: PetSize.Medium,
    gender: PetGender.Male,
    specialNotes: ''
  };

  petTypes = [
    { label: '🐕 Собака', value: PetType.Dog },
    { label: '🐈 Кіт', value: PetType.Cat },
    { label: '🐾 Інше', value: PetType.Other }
  ];

  petSizes = [
    { label: 'Маленький (до 5 кг)', value: PetSize.Small },
    { label: 'Середній (5-15 кг)', value: PetSize.Medium },
    { label: 'Великий (15-30 кг)', value: PetSize.Large },
    { label: 'Дуже великий (30+ кг)', value: PetSize.ExtraLarge }
  ];

  petGenders = [
    { label: 'Хлопчик', value: PetGender.Male },
    { label: 'Дівчинка', value: PetGender.Female }
  ];

  // Розпізнавання породи
  petPhotoUrl: string | null = null;
  breedPredictions: BreedPrediction[] = [];
  isRecognizing = false;
  modelLoading = false;

  // Сповіщення
  telegramLinked = false;
  telegramCode: string | null = null;
  loadingTelegram = false;
  emailNotificationsEnabled = true;
  notificationTypes = {
    reminders: true,
    confirmations: true,
    payments: true,
    promotions: false
  };

  constructor(
    private apiService: ApiService,
    private router: Router,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.apiService.isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/profile' } });
      return;
    }

    this.apiService.currentUser$.subscribe(user => {
      this.user = user;
      this.cdr.markForCheck();
    });

    this.loadData();
  }

  private loadData(): void {
    this.loading = true;

    this.apiService.getMyProfile().subscribe({
      next: (client) => {
        this.client = client;
        this.pets = client.pets || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      }
    });

    this.apiService.getMyAppointments().subscribe({
      next: (appointments) => {
        this.appointments = appointments;
        this.cdr.markForCheck();
      }
    });
  }

  // Улюбленці
  openPetDialog(pet?: Pet): void {
    // Скидаємо фото і передбачення
    this.petPhotoUrl = null;
    this.breedPredictions = [];

    if (pet) {
      this.editingPet = pet;
      this.petForm = {
        name: pet.name,
        type: pet.type,
        breed: pet.breed || '',
        age: pet.age || null,
        weight: pet.weight || null,
        size: pet.size,
        gender: pet.gender,
        specialNotes: pet.specialNotes || ''
      };
    } else {
      this.editingPet = null;
      this.petForm = {
        name: '',
        type: PetType.Dog,
        breed: '',
        age: null,
        weight: null,
        size: PetSize.Medium,
        gender: PetGender.Male,
        specialNotes: ''
      };
    }
    this.petDialogVisible = true;
    this.cdr.markForCheck();
  }

  // Завантаження та розпізнавання фото
  onPhotoSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];

    // Показуємо превью
    const reader = new FileReader();
    reader.onload = (e) => {
      this.petPhotoUrl = e.target?.result as string;
      this.cdr.markForCheck();
    };
    reader.readAsDataURL(file);

    // Розпізнаємо породу через серверний API
    this.recognizeBreed(file);
  }

  recognizeBreed(file: File): void {
    this.isRecognizing = true;
    this.breedPredictions = [];
    this.modelLoading = false;
    this.cdr.markForCheck();

    // Використовуємо серверний API для розпізнавання
    this.apiService.recognizeBreed(file).subscribe({
      next: (result) => {
        if (result.success) {
          // Формуємо список передбачень
          const predictions: BreedPrediction[] = [];

          // Основний результат
          predictions.push({
            breed: result.breed,
            confidence: result.confidence / 100, // Серверне API повертає у відсотках
            petType: result.petType === 'Кіт' ? 'cat' : 'dog'
          });

          // Альтернативи
          if (result.alternatives) {
            for (const alt of result.alternatives) {
              predictions.push({
                breed: alt.breed,
                confidence: alt.confidence / 100,
                petType: alt.petType === 'Кіт' ? 'cat' : 'dog'
              });
            }
          }

          this.breedPredictions = predictions;

          // Автозаповнюємо породу найкращим результатом
          const best = predictions[0];
          this.petForm.breed = best.breed;

          // Визначаємо тип тварини
          if (best.petType === 'dog') {
            this.petForm.type = PetType.Dog;
          } else if (best.petType === 'cat') {
            this.petForm.type = PetType.Cat;
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Породу розпізнано',
            detail: `${best.breed} (${Math.round(best.confidence * 100)}%)`
          });
        } else {
          this.messageService.add({
            severity: 'warn',
            summary: 'Породу не визначено',
            detail: result.errorMessage || 'Введіть породу вручну'
          });
        }

        this.isRecognizing = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Помилка розпізнавання:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Помилка',
          detail: err.error?.error || 'Не вдалося розпізнати породу'
        });
        this.isRecognizing = false;
        this.cdr.markForCheck();
      }
    });
  }

  selectBreed(prediction: BreedPrediction): void {
    this.petForm.breed = prediction.breed;
    if (prediction.petType === 'dog') {
      this.petForm.type = PetType.Dog;
    } else if (prediction.petType === 'cat') {
      this.petForm.type = PetType.Cat;
    }
    this.cdr.markForCheck();
  }

  savePet(): void {
    if (!this.petForm.name) {
      this.messageService.add({ severity: 'error', summary: 'Помилка', detail: "Введіть ім'я улюбленця" });
      return;
    }

    const petData = {
      name: this.petForm.name,
      type: this.petForm.type,
      breed: this.petForm.breed || undefined,
      age: this.petForm.age || undefined,
      weight: this.petForm.weight || undefined,
      size: this.petForm.size,
      gender: this.petForm.gender,
      specialNotes: this.petForm.specialNotes || undefined
    };

    const request = this.editingPet
      ? this.apiService.updatePet(this.editingPet.id, petData)
      : this.apiService.createPet(petData);

    request.subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Успіх',
          detail: this.editingPet ? 'Улюбленця оновлено' : 'Улюбленця додано'
        });
        this.petDialogVisible = false;
        this.loadData();
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Помилка',
          detail: err.error?.message || 'Не вдалося зберегти'
        });
        this.cdr.markForCheck();
      }
    });
  }

  deletePet(pet: Pet): void {
    if (confirm(`Видалити ${pet.name}?`)) {
      this.apiService.deletePet(pet.id).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Успіх', detail: 'Улюбленця видалено' });
          this.loadData();
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Помилка', detail: 'Не вдалося видалити' });
          this.cdr.markForCheck();
        }
      });
    }
  }

  // Записи
  goToPayment(appointment: Appointment): void {
    this.router.navigate(['/payment', appointment.id]);
  }

  cancelAppointment(appointment: Appointment): void {
    if (confirm('Скасувати запис?')) {
      this.apiService.cancelAppointment(appointment.id).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Успіх', detail: 'Запис скасовано' });
          this.loadData();
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Помилка', detail: 'Не вдалося скасувати' });
          this.cdr.markForCheck();
        }
      });
    }
  }

  getStatusClass(status: number): string {
    const classes: Record<number, string> = {
      0: 'status-pending',
      1: 'status-confirmed',
      2: 'status-in-progress',
      3: 'status-completed',
      4: 'status-cancelled'
    };
    return classes[status] || '';
  }

  formatDate(isoString: string): string {
    return new Date(isoString).toLocaleString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getPetIcon(type: PetType): string {
    return type === PetType.Dog ? '🐕' : type === PetType.Cat ? '🐈' : '🐾';
  }

  logout(): void {
    this.apiService.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }

  downloadReceipt(appointmentId: number): void {
    this.apiService.downloadReceipt(appointmentId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipt-${appointmentId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.messageService.add({
          severity: 'success',
          summary: 'Готово',
          detail: 'Чек завантажено'
        });
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Помилка',
          detail: 'Не вдалося завантажити чек'
        });
        this.cdr.markForCheck();
      }
    });
  }

  // Telegram
  getTelegramCode(): void {
    this.loadingTelegram = true;
    this.apiService.getTelegramCode().subscribe({
      next: (response: any) => {
        this.telegramCode = response.code;
        this.loadingTelegram = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Помилка',
          detail: 'Не вдалося отримати код'
        });
        this.loadingTelegram = false;
        this.cdr.markForCheck();
      }
    });
  }

  copyTelegramCode(): void {
    if (this.telegramCode) {
      navigator.clipboard.writeText(this.telegramCode);
      this.messageService.add({
        severity: 'success',
        summary: 'Скопійовано',
        detail: 'Код скопійовано в буфер обміну'
      });
    }
  }

  unlinkTelegram(): void {
    if (confirm('Відключити Telegram сповіщення?')) {
      this.loadingTelegram = true;
      this.apiService.unlinkTelegram().subscribe({
        next: () => {
          this.telegramLinked = false;
          this.telegramCode = null;
          this.loadingTelegram = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Готово',
            detail: 'Telegram відключено'
          });
          this.cdr.markForCheck();
        },
        error: () => {
          this.loadingTelegram = false;
          this.cdr.markForCheck();
        }
      });
    }
  }

  saveNotificationSettings(): void {
    // Автозбереження налаштувань
    this.apiService.saveNotificationSettings({
      emailEnabled: this.emailNotificationsEnabled,
      reminders: this.notificationTypes.reminders,
      confirmations: this.notificationTypes.confirmations,
      payments: this.notificationTypes.payments,
      promotions: this.notificationTypes.promotions
    }).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Збережено',
          detail: 'Налаштування оновлено',
          life: 2000
        });
      }
    });
  }
}
