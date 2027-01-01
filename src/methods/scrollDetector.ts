import { findScrollableParents } from './findScrollableParents';

type Callback = (element: HTMLElement) => void;

interface Cache {
  element: HTMLElement;
  scrollableParents: Set<HTMLElement>;
  callbacks: Set<Callback>;
}

function notify({ element, callbacks }: Cache) {
  callbacks.forEach((callback) => callback(element));
}

class ScrollDetector {
  private readonly map = new Map<HTMLElement, Cache>();
  private readonly childrenByParent = new Map<HTMLElement, Set<Cache>>();

  private onScroll = ({ target }: Event) => {
    if (target === window.document.body || target === window.document) {
      this.map.forEach(notify);
    } else if (target instanceof HTMLElement) {
      this.childrenByParent.get(target)?.forEach(notify);
    }
  };

  constructor() {
    window.addEventListener('scroll', this.onScroll);
  }

  public listenTo(element: HTMLElement, callback: Callback) {
    const existing = this.map.get(element);
    if (existing) {
      existing.callbacks.add(callback);
      return;
    }

    const cache: Cache = {
      element,
      callbacks: new Set([callback]),
      scrollableParents: new Set(findScrollableParents(element)),
    };
    this.map.set(element, cache);

    // A shared parent should dispatch a scroll only once, regardless of child count.
    cache.scrollableParents.forEach((parent) => {
      let children = this.childrenByParent.get(parent);
      if (!children) {
        children = new Set<Cache>();
        this.childrenByParent.set(parent, children);
        parent.addEventListener('scroll', this.onScroll);
      }
      children.add(cache);
    });
  }

  public removeListener(element: HTMLElement, callback: Callback) {
    const cache = this.map.get(element);
    if (!cache) {
      return;
    }

    cache.callbacks.delete(callback);
    if (cache.callbacks.size) {
      return;
    }

    this.map.delete(element);
    cache.scrollableParents.forEach((parent) => {
      const children = this.childrenByParent.get(parent);
      if (children) {
        children.delete(cache);
        if (!children.size) {
          parent.removeEventListener('scroll', this.onScroll);
          this.childrenByParent.delete(parent);
        }
      }
    });
  }
}

let detector: ScrollDetector | null = null;

export function scrollDetector() {
  if (!detector) {
    detector = new ScrollDetector();
  }
  return detector;
}
