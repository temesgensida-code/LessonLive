"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import redirect
from django.urls import include, path, re_path
from django.views.static import serve


def health_check(request):
    return JsonResponse({'status': 'ok'})


def redirect_verify_email(request):
    token = request.GET.get('token', '')
    return redirect(f"{settings.FRONTEND_BASE_URL}/verify-email?token={token}")


def redirect_invite(request, token):
    return redirect(f"{settings.FRONTEND_BASE_URL}/invite/{token}")


def redirect_reset_password(request):
    token = request.GET.get('token', '')
    return redirect(f"{settings.FRONTEND_BASE_URL}/reset-password?token={token}")


urlpatterns = [
    path('', health_check, name='root-healthz'),
    path('healthz/', health_check, name='healthz'),
    path('admin/', admin.site.urls),
    path('api/auth/', include('authentication.urls')),
    path('api/classrooms/', include('classroom.urls')),
    path('api/examinations/', include('examination.urls')),
    path('api/ai/', include('classroom.ai.urls')),

    # Frontend Redirection Fallbacks
    path('verify-email/', redirect_verify_email),
    path('verify-email', redirect_verify_email),
    path('invite/<str:token>/', redirect_invite),
    path('invite/<str:token>', redirect_invite),
    path('reset-password/', redirect_reset_password),
    path('reset-password', redirect_reset_password),
]

def serve_media(request, path):
    return serve(request, path, document_root=settings.MEDIA_ROOT)


media_prefix = settings.MEDIA_URL.lstrip('/')
if media_prefix:
    urlpatterns += [
        re_path(rf'^{media_prefix}(?P<path>.*)$', serve_media),
    ]
