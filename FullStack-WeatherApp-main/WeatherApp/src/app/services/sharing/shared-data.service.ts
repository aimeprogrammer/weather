import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SharedDataService {
  private role: string = '';
  private username: string = '';

  constructor() {}

  setRole(role: string) {
    this.role = role;
  }
  setName(username: string) {
    this.username = username;
  }
  getName(): string {
    return this.username;
  }
  getRole(): string {
    return this.role;
  }
}

