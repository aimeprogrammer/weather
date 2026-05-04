import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class UserStoreService {
  private fullName$ = new BehaviorSubject<string>('');
  private role$ = new BehaviorSubject<string>('');
  private userId$ = new BehaviorSubject<number | null>(null);
  private username$ = new BehaviorSubject<string>('');

  constructor() {}
  public getFullName() {
    return this.fullName$.asObservable();
  }

  public setFullName(fullname: string) {
    this.fullName$.next(fullname);
  }

  public getRole() {
    return this.role$.asObservable();
  }

  public getRoleFromStore(): Observable<string> {
    return this.role$.asObservable();
  }

  public storeRole(role: string) {
    this.role$.next(role);
  }

  public getUserIdFromStore(): Observable<number | null> {
    return this.userId$.asObservable();
  }

  public setUserId(id: number) {
    this.userId$.next(id);
  }

  public getUsernameFromStore(): Observable<string> {
    return this.username$.asObservable();
  }

  public setUsername(username: string) {
    this.username$.next(username);
  }
}

