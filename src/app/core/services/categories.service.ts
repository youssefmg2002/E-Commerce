import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs/internal/Observable';
import { environment } from '../../../environments/environment';
@Service()
export class CategoriesService {
    myHttp = inject(HttpClient)

    getAllCategories(): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/Categories`)
    }
    getSpecificCategory(id: string): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/Categories/${id}`)
    }
    getSubcategoriesByCategory(categoryId: string): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/categories/${categoryId}/subcategories`)
    }
    getSpecificSubcategory(id: string): Observable<any> {
        return this.myHttp.get(`${environment.baseUrl}/v1/subcategories/${id}`)
    }
}