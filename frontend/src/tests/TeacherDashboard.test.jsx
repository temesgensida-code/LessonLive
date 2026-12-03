import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TeacherDashboard from '../src-output/components/TeacherDashboard'
import * as apiClient from '../src-output/components/apiClient'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('../src-output/components/apiClient', () => ({
  API_BASE: 'http://testserver/api',
  apiFetch: vi.fn(),
}))

describe('TeacherDashboard component', () => {
  const setAccessToken = vi.fn()
  const refreshMe = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads classrooms and renders summary metrics on mount', async () => {
    apiClient.apiFetch.mockResolvedValueOnce({
      classrooms: [
        { class_id: 'bio101', name: 'Biology 101', students: ['s1', 's2'] },
      ],
    })

    render(
      <MemoryRouter>
        <TeacherDashboard
          refreshMe={refreshMe}
          accessToken="teacher-token"
          setAccessToken={setAccessToken}
        />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Biology 101')).toBeInTheDocument()
    })

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/classrooms/',
      {},
      { accessToken: 'teacher-token', setAccessToken }
    )
    expect(screen.getByText('ID: bio101')).toBeInTheDocument()
    expect(screen.getByText('Total Classrooms')).toBeInTheDocument()
    expect(screen.getByText('Enrolled Students')).toBeInTheDocument()
  })

  it('creates a new classroom via apiFetch and navigates to it', async () => {
    apiClient.apiFetch
      .mockResolvedValueOnce({ classrooms: [] })
      .mockResolvedValueOnce({
        classroom: { class_id: 'chem202', name: 'Chemistry 202' },
        redirect_url: '/classrooms/chem202',
      })
      .mockResolvedValueOnce({
        classrooms: [{ class_id: 'chem202', name: 'Chemistry 202', students: [] }],
      })

    render(
      <MemoryRouter>
        <TeacherDashboard
          refreshMe={refreshMe}
          accessToken="teacher-token"
          setAccessToken={setAccessToken}
        />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/No classrooms yet/i)).toBeInTheDocument()
    })

    const input = screen.getByLabelText(/class name/i)
    fireEvent.change(input, { target: { value: 'Chemistry 202' } })

    const submitBtn = screen.getByRole('button', { name: /create classroom/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(apiClient.apiFetch).toHaveBeenCalledWith(
        '/classrooms/create/',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Chemistry 202' }),
        },
        { accessToken: 'teacher-token', setAccessToken }
      )
    })

    await waitFor(() => {
      expect(refreshMe).toHaveBeenCalledTimes(1)
      expect(mockNavigate).toHaveBeenCalledWith('/classrooms/chem202')
    })
  })

  it('displays session expired error cleanly when create fails due to auth', async () => {
    apiClient.apiFetch
      .mockResolvedValueOnce({ classrooms: [] })
      .mockRejectedValueOnce(new Error('Authentication required'))

    render(
      <MemoryRouter>
        <TeacherDashboard
          refreshMe={refreshMe}
          accessToken="expired-token"
          setAccessToken={setAccessToken}
        />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText(/No classrooms yet/i)).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText(/class name/i), {
      target: { value: 'Physics 101' },
    })
    fireEvent.click(screen.getByRole('button', { name: /create classroom/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Your session is not active. Please log in first.'
      )
    })
    expect(mockNavigate).not.toHaveBeenCalled()
  })
})
