import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs/internal/Observable';
import { environment } from '../../../environments/environment';
@Service()
export class ProductsService {
    myHttp = inject(HttpClient)

    getAllProducts(params?: Record<string, string>): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/Products`, { params })
    }
    getSpecificProduct(id: string): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/Products/${id}`)
    }
    getProductsByCategory(categoryId: string): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/Products`, {
            params: { 'category[in]': categoryId },
        })
    }
}
 