import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Service()
export class BrandsService {
  private readonly http = inject(HttpClient);

  getAllBrands(): Observable<any> {
    return this.http.get(`${environment.baseUrl}/v1/brands`);
  }

  getSpecificBrand(id: string): Observable<any> {
    return this.http.get(`${environment.baseUrl}/v1/brands/${id}`);
  }
}
