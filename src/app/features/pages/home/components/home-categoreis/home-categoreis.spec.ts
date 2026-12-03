import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeCategoreis } from './home-categoreis';

describe('HomeCategoreis', () => {
  let component: HomeCategoreis;
  let fixture: ComponentFixture<HomeCategoreis>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeCategoreis],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeCategoreis);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
