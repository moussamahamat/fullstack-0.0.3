# MedicalApp

## Cloner

`git clone git@gitlab.com:moussamahamat/medicalapp.git`

cd medicalapp

## Création de variables d'environnement

**Linux:**

`python3  -m venv venv `

**Windows:**

`python -m venv venv`

## Activation de variables d'environment

**Linux:**

`source venv/bin/activate`

**Windows:**

`venv\Scripts\activate`

## Installation de packages

`pip install -r requirements.txt`

## Migration de ce projet

`python manage.py makemigrations users`

`python manage.py migrate`

## Compilation de ce projet

`python manage.py runserver`

## Navigation

`http://127.0.0.1:8000/api/users/`

`http://127.0.0.1:8000/api/token/`

`http://127.0.0.1:8000/admin`


## Utilisation

Création des elements ci dessous:

- Hôpital :  http://127.0.0.1:8000/api/users/hospitals/
- Département: http://127.0.0.1:8000/api/users/departments/
- Docteur : http://127.0.0.1:8000/api/users/doctors/
- Patient : http://127.0.0.1:8000/api/users/patients/
- Employé : http://127.0.0.1:8000/api/users/employees/
- Rendez-vous : http://127.0.0.1:8000/api/users/appointments/
- Assurance : http://127.0.0.1:8000/api/users/insurance-policies/
- Prescription : http://127.0.0.1:8000/api/users/prescriptions/
- Dossier médical : http://127.0.0.1:8000/api/users/medical-records/
