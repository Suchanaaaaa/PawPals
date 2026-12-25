import { apiFetch } from '../utils/api';
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL =
  process.env.REACT_APP_API_URL ||
  'https://paw-pals-backend.vercel.app';

export default function AdminDashboard() {
  const [pendingPets, setPendingPets] = useState([]);
  const [adoptionRequests, setAdoptionRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  // ==========================================
  // Fetch Pending Pets
  // ==========================================
  const fetchPendingPets = useCallback(async () => {
    const res = await apiFetch(
  '/api/pets/admin/pending'
);

    const data = await res.json();

    if (res.status === 401) {
      navigate('/login');
      return;
    }

    if (res.status === 403) {
      alert('Admin access required');
      navigate('/');
      return;
    }

    if (!res.ok) {
      throw new Error(data.message || 'Failed to load pets');
    }

    setPendingPets(data);
  }, [navigate]);

  // ==========================================
  // Fetch Adoption Requests
  // ==========================================
  const fetchAdoptionRequests = useCallback(async () => {
    const res = await apiFetch(
  '/api/adoptions/admin/all'
);

    const data = await res.json();

    if (res.status === 401) {
      navigate('/login');
      return;
    }

    if (res.status === 403) {
      alert('Admin access required');
      navigate('/');
      return;
    }

    if (!res.ok) {
      throw new Error(
        data.message || 'Failed to load adoption requests'
      );
    }

    setAdoptionRequests(data);
  }, [navigate]);

  // ==========================================
  // Load Dashboard and Verify Admin
  // ==========================================
  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        // Verify logged-in user from backend
        const authRes = await fetch(
          `${API_URL}/api/auth/me`,
          {
            credentials: 'include'
          }
        );

        if (authRes.status === 401) {
          alert('Please login first');
          navigate('/login');
          return;
        }

        if (!authRes.ok) {
          throw new Error('Unable to verify login session');
        }

        const authData = await authRes.json();
        const currentUser = authData.user || authData;

        // Check admin role
        if (currentUser.role !== 'admin') {
          alert('Admin access required');
          navigate('/');
          return;
        }

        // Load dashboard data
        await Promise.all([
          fetchPendingPets(),
          fetchAdoptionRequests()
        ]);

      } catch (err) {
        console.error('Dashboard error:', err);

        if (isMounted) {
          setError(err.message || 'Failed to load dashboard');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [
    navigate,
    fetchPendingPets,
    fetchAdoptionRequests
  ]);

  // ==========================================
  // Approve Pet
  // ==========================================
  const handleApprovePet = async (id) => {
    try {
     const res = await apiFetch(
  `/api/pets/admin/approve/${id}`,
  {
    method: 'PUT'
  }
);

      const data = await res.json();

      if (res.status === 401) {
        navigate('/login');
        return;
      }

      if (res.ok) {
        alert('Pet approved successfully!');

        setPendingPets((prevPets) =>
          prevPets.filter((pet) => pet._id !== id)
        );
      } else {
        alert(data.message || 'Failed to approve pet');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to backend');
    }
  };

  // ==========================================
  // Reject Pet
  // ==========================================
  const handleRejectPet = async (id) => {
    const confirmReject = window.confirm(
      'Are you sure you want to reject this pet?'
    );

    if (!confirmReject) {
      return;
    }

    try {
      const res = await apiFetch(
  `/api/pets/admin/reject/${id}`,
  {
    method: 'PUT'
  }
);

      const data = await res.json();

      if (res.status === 401) {
        navigate('/login');
        return;
      }

      if (res.ok) {
        alert('Pet rejected successfully!');

        setPendingPets((prevPets) =>
          prevPets.filter((pet) => pet._id !== id)
        );
      } else {
        alert(data.message || 'Failed to reject pet');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to backend');
    }
  };

  // ==========================================
  // Approve Adoption Request
  // ==========================================
  const handleApproveAdoption = async (id) => {
    const confirmApprove = window.confirm(
      'Approve this adoption request? The pet will be marked as Adopted.'
    );

    if (!confirmApprove) {
      return;
    }

    try {
     const res = await apiFetch(
  `/api/adoptions/admin/approve/${id}`,
  {
    method: 'PUT'
  }
);

      const data = await res.json();

      if (res.status === 401) {
        navigate('/login');
        return;
      }

      if (res.ok) {
        alert('Adoption approved successfully!');

        await fetchAdoptionRequests();
      } else {
        alert(
          data.message ||
          'Failed to approve adoption request'
        );
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to backend');
    }
  };

  // ==========================================
  // Reject Adoption Request
  // ==========================================
  const handleRejectAdoption = async (id) => {
    const confirmReject = window.confirm(
      'Are you sure you want to reject this adoption request?'
    );

    if (!confirmReject) {
      return;
    }

    try {
      const res = await apiFetch(
  `/api/adoptions/admin/reject/${id}`,
  {
    method: 'PUT'
  }
);

      const data = await res.json();

      if (res.status === 401) {
        navigate('/login');
        return;
      }

      if (res.ok) {
        alert('Adoption request rejected successfully!');

        await fetchAdoptionRequests();
      } else {
        alert(
          data.message ||
          'Failed to reject adoption request'
        );
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to backend');
    }
  };

  // ==========================================
  // Loading
  // ==========================================
  if (loading) {
    return (
      <h3
        style={{
          textAlign: 'center',
          marginTop: '50px'
        }}
      >
        Loading admin dashboard...
      </h3>
    );
  }

  // ==========================================
  // Error
  // ==========================================
  if (error) {
    return (
      <div
        style={{
          maxWidth: '700px',
          margin: '50px auto',
          padding: '20px',
          textAlign: 'center'
        }}
      >
        <h2>Admin Dashboard</h2>

        <p style={{ color: 'red' }}>
          {error}
        </p>

        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '10px 20px',
            backgroundColor: '#2e7d32',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  // ==========================================
  // Dashboard UI
  // ==========================================
  return (
    <div
      style={{
        maxWidth: '1100px',
        margin: '40px auto',
        padding: '20px'
      }}
    >

      <h1 style={{ color: '#2e7d32' }}>
        Admin Dashboard
      </h1>

      <p style={{ color: '#666' }}>
        Manage pet submissions and adoption requests.
      </p>

      {/* ======================================
          PET SUBMISSIONS
      ====================================== */}

      <h2 style={{ marginTop: '35px' }}>
        🐾 Pet Submissions
      </h2>

      <div
        style={{
          marginTop: '15px',
          marginBottom: '20px',
          padding: '15px',
          backgroundColor: '#fff3cd',
          border: '1px solid #ffeeba',
          borderRadius: '8px'
        }}
      >
        <strong>Pending Submissions:</strong>{' '}
        {pendingPets.length}
      </div>

      {pendingPets.length === 0 ? (

        <div
          style={{
            textAlign: 'center',
            padding: '30px',
            border: '1px solid #ddd',
            borderRadius: '8px'
          }}
        >
          <h3>No pending pet submissions</h3>

          <p>
            All pet submissions have been reviewed.
          </p>
        </div>

      ) : (

        <div
          style={{
            display: 'grid',
            gap: '20px'
          }}
        >

          {pendingPets.map((pet) => (

            <div
              key={pet._id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '20px',
                backgroundColor: '#fff'
              }}
            >

              {pet.image && (
                <img
                  src={pet.image}
                  alt={pet.name}
                  style={{
                    width: '180px',
                    height: '140px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    marginBottom: '15px'
                  }}
                />
              )}

              <h3>{pet.name}</h3>

              <p>
                <strong>Category:</strong>{' '}
                {pet.category}
              </p>

              <p>
                <strong>Age:</strong>{' '}
                {pet.age} years
              </p>

              <p>
                <strong>Gender:</strong>{' '}
                {pet.gender || 'Not provided'}
              </p>

              <p>
                <strong>Location:</strong>{' '}
                {pet.location || 'Not provided'}
              </p>

              <p>
                <strong>Description:</strong>{' '}
                {pet.description}
              </p>

              {pet.owner && (
                <div
                  style={{
                    marginTop: '15px',
                    padding: '12px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '6px'
                  }}
                >
                  <strong>Submitted By</strong>

                  <p>
                    Name: {pet.owner.name}
                  </p>

                  <p>
                    Email: {pet.owner.email}
                  </p>
                </div>
              )}

              <div
                style={{
                  marginTop: '20px',
                  display: 'flex',
                  gap: '10px'
                }}
              >

                <button
                  onClick={() =>
                    handleApprovePet(pet._id)
                  }
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#2e7d32',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Approve
                </button>

                <button
                  onClick={() =>
                    handleRejectPet(pet._id)
                  }
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#d32f2f',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  Reject
                </button>

              </div>

            </div>
          ))}

        </div>
      )}

      {/* ======================================
          ADOPTION REQUESTS
      ====================================== */}

      <h2 style={{ marginTop: '50px' }}>
        📩 Adoption Requests
      </h2>

      <div
        style={{
          marginTop: '15px',
          marginBottom: '20px',
          padding: '15px',
          backgroundColor: '#e3f2fd',
          border: '1px solid #90caf9',
          borderRadius: '8px'
        }}
      >
        <strong>Total Requests:</strong>{' '}
        {adoptionRequests.length}
      </div>

      {adoptionRequests.length === 0 ? (

        <div
          style={{
            textAlign: 'center',
            padding: '30px',
            border: '1px solid #ddd',
            borderRadius: '8px'
          }}
        >
          <h3>No adoption requests yet</h3>

          <p>
            Adoption applications will appear here.
          </p>
        </div>

      ) : (

        <div
          style={{
            display: 'grid',
            gap: '20px'
          }}
        >

          {adoptionRequests.map((request) => (

            <div
              key={request._id}
              style={{
                border: '1px solid #ddd',
                borderRadius: '10px',
                padding: '20px',
                backgroundColor: '#fff'
              }}
            >

              <h3>
                🐾 Pet:{' '}
                {request.pet
                  ? request.pet.name
                  : 'Pet not found'}
              </h3>

              <p>
                <strong>Status:</strong>{' '}
                {request.status}
              </p>

              {/* Adopter */}
              {request.adopter && (
                <div
                  style={{
                    marginTop: '15px',
                    padding: '15px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '6px'
                  }}
                >

                  <h4>👤 Applicant Information</h4>

                  <p>
                    <strong>Name:</strong>{' '}
                    {request.adopter.name}
                  </p>

                  <p>
                    <strong>Email:</strong>{' '}
                    {request.adopter.email}
                  </p>

                  <p>
                    <strong>Phone:</strong>{' '}
                    {request.phone}
                  </p>

                  <p>
                    <strong>Address:</strong>{' '}
                    {request.address}
                  </p>

                </div>
              )}

              {/* Message */}
              <div
                style={{
                  marginTop: '15px',
                  padding: '15px',
                  backgroundColor: '#fafafa',
                  borderRadius: '6px'
                }}
              >

                <strong>
                  Why they want to adopt:
                </strong>

                <p>
                  {request.message}
                </p>

              </div>

              {/* Action Buttons */}
              {request.status === 'Pending' && (

                <div
                  style={{
                    marginTop: '20px',
                    display: 'flex',
                    gap: '10px'
                  }}
                >

                  <button
                    onClick={() =>
                      handleApproveAdoption(request._id)
                    }
                    style={{
                      padding: '10px 20px',
                      backgroundColor: '#1a571d',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    Approve Adoption
                  </button>

                  <button
                    onClick={() =>
                      handleRejectAdoption(request._id)
                    }
                    style={{
                      padding: '10px 20px',
                      backgroundColor: '#d32f2f',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    Reject
                  </button>

                </div>
              )}

            </div>

          ))}

        </div>
      )}

    </div>
  );
}
