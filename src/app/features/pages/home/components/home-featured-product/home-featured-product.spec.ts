import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeFeaturedProduct } from './home-featured-product';

describe('HomeFeaturedProduct', () => {
  let component: HomeFeaturedProduct;
  let fixture: ComponentFixture<HomeFeaturedProduct>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeFeaturedProduct],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeFeaturedProduct);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
