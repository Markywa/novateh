import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SliderComponent } from './slider.component';

describe('Homepage slider', () => {
  function touch(target: HTMLElement, type: string, clientX: number) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'touches', { value: [{ clientX }] });
    target.dispatchEvent(event);
    return event;
  }

  function render() {
    TestBed.configureTestingModule({
      imports: [SliderComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(SliderComponent);
    fixture.componentRef.setInput('slides', [
      { title: 'K-FLEX', imageSrc: '', description: '', buttonLink: 'brand/k-flex' },
      { title: 'ПРОМТЕХИЗОЛ', imageSrc: '', description: '', buttonLink: 'promtehizol' },
    ]);
    fixture.detectChanges();
    return fixture;
  }

  it('leaves a tap on the detail link to the browser', () => {
    const fixture = render();
    const link = fixture.nativeElement.querySelector('.slide a');
    const event = touch(link, 'touchstart', 120);
    expect(event.defaultPrevented).toBeFalse();
    expect(fixture.componentInstance.isDragging).toBeFalse();
    expect(link.getAttribute('href')).toBe('/brand/k-flex');
  });

  it('resets a cancelled gesture without advancing to another slide', () => {
    const fixture = render();
    const slider = fixture.componentInstance;
    const target = fixture.nativeElement.querySelector('.slide-left');
    touch(target, 'touchstart', 250);
    touch(target, 'touchmove', 50);
    expect(slider.dragOffset).toBeLessThan(0);
    target.dispatchEvent(new Event('touchcancel', { bubbles: true }));
    expect(slider.currentIndex).toBe(0);
    expect(slider.dragOffset).toBe(0);
    expect(slider.isDragging).toBeFalse();
  });

  it('makes only the selected slide interactive', () => {
    const fixture = render();
    const buttons = fixture.nativeElement.querySelectorAll('button.dot');
    buttons[1].click();
    fixture.detectChanges();
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    const links = fixture.nativeElement.querySelectorAll('.slide:not([inert]) a');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe('/brand/promtehizol');
  });
});
