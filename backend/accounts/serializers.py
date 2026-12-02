from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = get_user_model()
        fields = ('id', 'username', 'first_name', 'last_name', 'is_staff')
        read_only_fields = fields


class CredentialsSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(
        max_length=1024, trim_whitespace=False, write_only=True,
        style={'input_type': 'password'},
    )

    def validate(self, attrs):
        attrs['user'] = authenticate(
            request=self.context['request'], username=attrs['username'],
            password=attrs['password'],
        )
        return attrs