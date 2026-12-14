import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../App.vue'

describe('App', () => {
  it('renders the timer, heatmap, and data transfer controls', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toContain('Start')
    expect(wrapper.find('.heatmap').exists()).toBe(true)
    expect(wrapper.text()).toContain('Export JSON')
    expect(wrapper.text()).toContain('Import JSON')
    wrapper.unmount()
  })
})
