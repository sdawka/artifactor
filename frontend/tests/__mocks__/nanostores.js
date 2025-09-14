// Mock nanostores for testing
class MockMapStore {
  constructor(initialValue = {}) {
    this._value = initialValue
    this._listeners = new Set()
  }

  get() {
    return this._value
  }

  set(value) {
    this._value = value
    this._listeners.forEach(listener => listener(value))
  }

  setKey(key, value) {
    this._value = { ...this._value, [key]: value }
    this._listeners.forEach(listener => listener(this._value))
  }

  subscribe(callback) {
    this._listeners.add(callback)
    return () => this._listeners.delete(callback)
  }
}

class MockAtom {
  constructor(initialValue = null) {
    this._value = initialValue
    this._listeners = new Set()
  }

  get() {
    return this._value
  }

  set(value) {
    this._value = value
    this._listeners.forEach(listener => listener(value))
  }

  subscribe(callback) {
    this._listeners.add(callback)
    return () => this._listeners.delete(callback)
  }
}

export const MapStore = MockMapStore
export const Atom = MockAtom
export const map = (initialValue) => new MockMapStore(initialValue)
export const atom = (initialValue) => new MockAtom(initialValue)
export const computed = (stores, compute) => {
  const result = new MockAtom()
  const update = () => {
    const values = stores.map(store => store.get())
    result.set(compute(...values))
  }
  stores.forEach(store => store.subscribe(update))
  update() // Initial computation
  return result
}